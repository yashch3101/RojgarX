import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Camera,
  useCameraDevice,
  useCameraPermission,
} from "react-native-vision-camera";

import {
  Face,
  useFaceDetectorOutput,
} from "react-native-vision-camera-face-detector";

type FaceIntegrityMonitorProps = {
  enabled?: boolean;
  cameraFacing?: "front" | "back";
  showDebug?: boolean;
  onStatusChange?: (
    status: string,
    faceCount: number
  ) => void;
};

const STATUS_DEBOUNCE_MS = 700;

function FaceIntegrityMonitor({
  enabled = true,
  cameraFacing = "front",
  showDebug = false,
  onStatusChange,
}: FaceIntegrityMonitorProps) {
  // --------------------------------------------------
  // CAMERA DEVICE / PERMISSION
  // --------------------------------------------------

  const device = useCameraDevice(cameraFacing);

  const {
    hasPermission,
    requestPermission,
  } = useCameraPermission();

  // --------------------------------------------------
  // LIFECYCLE
  // --------------------------------------------------

  const mountedRef = useRef(true);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
        statusTimerRef.current = null;
      }
    };
  }, []);

  // --------------------------------------------------
  // FACE STATE
  // --------------------------------------------------

  const [faceCount, setFaceCount] = useState(0);
  const [status, setStatus] = useState("INITIALIZING...");

  const lastCommittedCountRef = useRef<number>(-1);
  const lastCommittedStatusRef = useRef<string>("");
  const pendingStatusRef = useRef<string | null>(null);
  const pendingFaceCountRef = useRef(0);

  // --------------------------------------------------
  // REQUEST CAMERA PERMISSION
  // --------------------------------------------------

  useEffect(() => {
    if (!enabled || hasPermission) {
      return;
    }

    let cancelled = false;

    console.log("📷 REQUESTING CAMERA PERMISSION...");

    requestPermission()
      .then((result) => {
        if (cancelled || !mountedRef.current) {
          return;
        }

        console.log("📷 CAMERA PERMISSION RESULT:", result);
      })
      .catch((error) => {
        if (cancelled || !mountedRef.current) {
          return;
        }

        console.error("❌ CAMERA PERMISSION ERROR:", error);
        setStatus("CAMERA_PERMISSION_ERROR");
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, hasPermission, requestPermission]);

  // --------------------------------------------------
  // COMMIT FACE STATUS
  //
  // A short debounce prevents one/two missed detector
  // frames from becoming a false integrity violation.
  // --------------------------------------------------

  const commitFaceStatus = useCallback(
    (nextStatus: string, count: number) => {
      if (!mountedRef.current || !enabled) {
        return;
      }

      if (
        lastCommittedStatusRef.current === nextStatus &&
        lastCommittedCountRef.current === count
      ) {
        return;
      }

      lastCommittedStatusRef.current = nextStatus;
      lastCommittedCountRef.current = count;

      setFaceCount(count);
      setStatus(nextStatus);

      console.log(
        "👤 FACE STATUS:",
        nextStatus,
        "| COUNT:",
        count
      );

      onStatusChange?.(nextStatus, count);
    },
    [enabled, onStatusChange]
  );

  // --------------------------------------------------
  // FACE DETECTOR CALLBACK
  // --------------------------------------------------

  const handleFacesDetected = useCallback(
    (detectedFaces: Face[]) => {
      if (!mountedRef.current || !enabled) {
        return;
      }

      const count = detectedFaces.length;

      const nextStatus =
        count === 0
          ? "NO_FACE_DETECTED"
          : count === 1
          ? "SINGLE_FACE_DETECTED"
          : "MULTIPLE_FACES_DETECTED";

      /*
       * A single face can be committed immediately.
       * Missing/multiple-face states are held briefly so
       * transient detector noise does not create integrity
       * events.
       */
      const delay =
        nextStatus === "SINGLE_FACE_DETECTED"
          ? 0
          : STATUS_DEBOUNCE_MS;

      pendingStatusRef.current = nextStatus;
      pendingFaceCountRef.current = count;

      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
        statusTimerRef.current = null;
      }

      if (delay === 0) {
        commitFaceStatus(nextStatus, count);
        pendingStatusRef.current = null;
        return;
      }

      statusTimerRef.current = setTimeout(() => {
        statusTimerRef.current = null;

        if (!mountedRef.current || !enabled) {
          return;
        }

        /*
         * Ignore this timer if a newer detector state arrived.
         */
        if (pendingStatusRef.current !== nextStatus) {
          return;
        }

        commitFaceStatus(
          pendingStatusRef.current,
          pendingFaceCountRef.current
        );

        pendingStatusRef.current = null;
      }, delay);
    },
    [commitFaceStatus, enabled]
  );

  const handleFaceDetectorError = useCallback(
    (error: any) => {
      console.error("❌ FACE DETECTOR ERROR:", error);

      if (!mountedRef.current || !enabled) {
        return;
      }

      setStatus("FACE_DETECTOR_ERROR");
    },
    [enabled]
  );

  // --------------------------------------------------
  // FACE DETECTOR OUTPUT
  // --------------------------------------------------

  const faceDetectorOutput = useFaceDetectorOutput({
    performanceMode: "fast",
    runClassifications: false,
    runContours: false,
    runLandmarks: false,
    minFaceSize: 0.1,
    trackingEnabled: true,
    cameraFacing,
    autoMode: true,
    onFacesDetected: handleFacesDetected,
    onError: handleFaceDetectorError,
  });

  /*
   * Keep output identity stable. Recreating this array on
   * every render can unnecessarily reconfigure the native
   * camera stream.
   */
  const cameraOutputs = useMemo(
    () => [faceDetectorOutput],
    [faceDetectorOutput]
  );

  // --------------------------------------------------
  // CAMERA / DETECTOR READINESS
  // --------------------------------------------------

  useEffect(() => {
    if (!enabled) {
      if (statusTimerRef.current) {
        clearTimeout(statusTimerRef.current);
        statusTimerRef.current = null;
      }

      pendingStatusRef.current = null;
      lastCommittedCountRef.current = -1;
      lastCommittedStatusRef.current = "";
      setFaceCount(0);
      setStatus("CAMERA PAUSED");

      return;
    }

    if (!device) {
      setStatus("NO CAMERA DEVICE");
      return;
    }

    if (!hasPermission) {
      setStatus("CAMERA PERMISSION REQUIRED");
      return;
    }

    if (!faceDetectorOutput) {
      setStatus("FACE DETECTOR INITIALIZING...");
      return;
    }

    setStatus("CAMERA ACTIVE — LOOK AT CAMERA");
  }, [
    enabled,
    device,
    hasPermission,
    faceDetectorOutput,
  ]);

  // --------------------------------------------------
  // NO CAMERA
  // --------------------------------------------------

  if (!device) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          ❌ NO {cameraFacing === "front" ? "FRONT" : "BACK"} CAMERA FOUND
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // PERMISSION NOT GRANTED
  // --------------------------------------------------

  if (!hasPermission) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>
          📷 CAMERA PERMISSION REQUIRED
        </Text>

        <Text style={[styles.text, styles.small]}>
          Please allow camera permission
        </Text>
      </View>
    );
  }

  // --------------------------------------------------
  // CAMERA
  // --------------------------------------------------

  return (
    <View style={styles.container}>
      <Camera
        style={StyleSheet.absoluteFill}
        device={device}
        isActive={enabled}
        outputs={cameraOutputs}
      />

      {/* DEBUG PANEL - DEVELOPMENT ONLY */}
      {showDebug && (
        <View style={styles.debugPanel}>
          <Text style={styles.title}>
            FACE DETECTION TEST
          </Text>

          <Text style={styles.status}>
            {status}
          </Text>

          <Text style={styles.count}>
            FACE COUNT: {faceCount}
          </Text>

          <Text style={styles.info}>
            {faceCount === 0
              ? "🔴 NO FACE"
              : faceCount === 1
              ? "🟢 SINGLE FACE"
              : "🟠 MULTIPLE FACES"}
          </Text>
        </View>
      )}

      {showDebug && (
        <View
          pointerEvents="none"
          style={styles.faceGuide}
        />
      )}

      {showDebug && (
        <View style={styles.bottomPanel}>
          <Text style={styles.bottomText}>
            Put your face inside the frame
          </Text>

          <Text style={styles.bottomText}>
            Move another person into the frame
            to test MULTIPLE FACE
          </Text>
        </View>
      )}
    </View>
  );
}

// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
    padding: 30,
  },

  text: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },

  small: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: "400",
  },

  errorText: {
    color: "#ff4444",
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
  },

  debugPanel: {
    position: "absolute",
    top: 50,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.82)",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    zIndex: 10,
  },

  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 8,
  },

  status: {
    color: "#00e5ff",
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 10,
  },

  count: {
    color: "#00ff88",
    fontSize: 28,
    fontWeight: "900",
    marginBottom: 5,
  },

  info: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },

  faceGuide: {
    position: "absolute",
    width: 260,
    height: 330,
    borderWidth: 3,
    borderColor: "#00ff88",
    borderRadius: 160,
    alignSelf: "center",
    top: "28%",
    zIndex: 5,
  },

  bottomPanel: {
    position: "absolute",
    bottom: 45,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.78)",
    borderRadius: 15,
    padding: 15,
    zIndex: 10,
  },

  bottomText: {
    color: "#fff",
    textAlign: "center",
    fontSize: 14,
    marginBottom: 5,
  },
});

export default memo(FaceIntegrityMonitor);