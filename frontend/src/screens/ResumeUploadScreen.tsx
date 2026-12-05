import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Modal,
  ActivityIndicator,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather, FontAwesome } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';

import { api } from '../services/api';

const ResumeUploadScreen = ({ navigation }: any) => {
  const insets = useSafeAreaInsets();

  const [isUploading, setIsUploading] = useState(false);


  type PopupType = 'success' | 'error' | 'info';

  const [popup, setPopup] = useState<{
    visible: boolean;
    type: PopupType;
    title: string;
    message: string;
    buttonText: string;
    onConfirm?: () => void;
  }>({
    visible: false,
    type: 'info',
    title: '',
    message: '',
    buttonText: 'OK',
  });

  const popupOpacity = useRef(new Animated.Value(0)).current;
  const popupScale = useRef(new Animated.Value(0.85)).current;

  const showPopup = (
    type: PopupType,
    title: string,
    message: string,
    buttonText = 'OK',
    onConfirm?: () => void
  ) => {
    popupOpacity.setValue(0);
    popupScale.setValue(0.85);
    setPopup({ visible: true, type, title, message, buttonText, onConfirm });
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(popupScale, { toValue: 1, tension: 65, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  const closePopup = () => {
    const callback = popup.onConfirm;
    Animated.parallel([
      Animated.timing(popupOpacity, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(popupScale, { toValue: 0.9, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setPopup((prev) => ({ ...prev, visible: false, onConfirm: undefined }));
      if (callback) callback();
    });
  };

  // Animation Values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),

      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 20,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // =========================================================
  // PICK + UPLOAD RESUME
  // =========================================================

  const handleUploadResume = async () => {
    if (isUploading) {
      return;
    }

    try {
      // -------------------------------------------------------
      // 1. Open document picker
      // -------------------------------------------------------

      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: true,
        multiple: false,
      });

      // User cancelled picker
      if (result.canceled) {
        return;
      }

      const file = result.assets?.[0];

      if (!file) {
        showPopup('error', 'Resume Required', 'Please select a resume file.', 'Select File');
        return;
      }

      // -------------------------------------------------------
      // 2. Validate file name
      // -------------------------------------------------------

      const fileName = file.name || '';

      const extension = fileName
        .split('.')
        .pop()
        ?.toLowerCase();

      const allowedExtensions = ['pdf', 'doc', 'docx'];

      if (!extension || !allowedExtensions.includes(extension)) {
        showPopup('error', 'Invalid File', 'Please upload a PDF, DOC or DOCX file.', 'Try Again');
        return;
      }

      // -------------------------------------------------------
      // 3. Validate file size
      // -------------------------------------------------------

      const maxFileSize = 5 * 1024 * 1024;

      if (file.size && file.size > maxFileSize) {
        showPopup('error', 'File Too Large', 'Resume size must be less than 5 MB.', 'Got It');
        return;
      }

      // -------------------------------------------------------
      // 4. Start upload
      // -------------------------------------------------------

      setIsUploading(true);

      const formData = new FormData();

      formData.append(
        'file',
        {
          uri: file.uri,
          name: fileName,
          type:
            file.mimeType ||
            'application/octet-stream',
        } as any
      );

      console.log('Uploading resume:', {
        name: fileName,
        uri: file.uri,
        type: file.mimeType,
        size: file.size,
      });

      // -------------------------------------------------------
      // 5. Send to backend
      // -------------------------------------------------------

      const response = await api.post(
        '/resume/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );

      console.log(
        'Resume upload response:',
        response.data
      );

      // -------------------------------------------------------
      // 6. Check backend response
      // -------------------------------------------------------

      if (
        response.data?.processing_status === 'processed' &&
        response.data?.text_extracted
      ) {
        showPopup(
          'success',
          'Resume Uploaded',
          'Your resume has been uploaded and processed successfully.',
          'Continue',
          () => navigation.navigate('ConnectProfiles')
        );
      } else {
        showPopup(
          'info',
          'Resume Uploaded',
          'Resume was uploaded, but text could not be processed yet.',
          'Continue',
          () => navigation.navigate('ConnectProfiles')
        );
      }

    } catch (error: any) {
      console.log(
        'Resume Upload Error:',
        error
      );

      const message =
        error?.response?.data?.detail ||
        'Unable to upload resume. Please try again.';

      showPopup('error', 'Upload Failed', message, 'Try Again');

    } finally {
      setIsUploading(false);
    }
  };

  return (
    <View
      style={[
        styles.mainContainer,
        {
          paddingTop: insets.top,
        },
      ]}
    >

      {/* Back Button */}

      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        disabled={isUploading}
      >
        <Ionicons
          name="arrow-back"
          size={24}
          color="#FFFFFF"
        />
      </TouchableOpacity>


      <Animated.View
        style={[
          styles.contentWrapper,
          {
            opacity: fadeAnim,
            transform: [
              {
                translateY: slideAnim,
              },
            ],
            paddingBottom:
              insets.bottom > 0
                ? insets.bottom + 20
                : 40,
          },
        ]}
      >

        {/* Top Titles */}

        <View style={styles.titleSection}>

          <Text style={styles.mainTitle}>
            Upload your Resume
          </Text>

          <Text style={styles.subtitle}>
            Our AI will analyze your profile{'\n'}
            and build it automatically
          </Text>

        </View>


        {/* Upload Area */}

        <View style={styles.middleSection}>

          <TouchableOpacity
            style={[
              styles.uploadBox,
              isUploading && styles.uploadBoxDisabled,
            ]}
            activeOpacity={0.7}
            onPress={handleUploadResume}
            disabled={isUploading}
          >

            <View style={styles.iconCircle}>

              {isUploading ? (
                <ActivityIndicator
                  size="large"
                  color="#FF6B00"
                />
              ) : (
                <Feather
                  name="upload"
                  size={28}
                  color="#FF6B00"
                />
              )}

            </View>


            <Text style={styles.uploadText}>
              {isUploading
                ? 'Uploading Resume...'
                : 'Upload Resume'}
            </Text>


            <Text style={styles.formatText}>
              PDF, DOC, DOCX (Max 5MB)
            </Text>

          </TouchableOpacity>


          {/* Divider */}

          <View style={styles.dividerContainer}>

            <View style={styles.line} />

            <Text style={styles.orText}>
              or
            </Text>

            <View style={styles.line} />

          </View>


          {/* LinkedIn */}

          <TouchableOpacity
            style={styles.linkedinBtn}
            activeOpacity={0.8}
            disabled={isUploading}
            onPress={() => {
              showPopup('info', 'Coming Soon', 'LinkedIn import will be integrated later.', 'Got It');
            }}
          >

            <FontAwesome
              name="linkedin-square"
              size={22}
              color="#0A66C2"
            />

            <Text style={styles.linkedinText}>
              Import from LinkedIn
            </Text>

          </TouchableOpacity>

        </View>


        {/* Bottom Text */}

        <TouchableOpacity
          disabled={isUploading}
          activeOpacity={0.6}
        >
          <Text style={styles.bottomText}>
            You can update it later
          </Text>
        </TouchableOpacity>

      </Animated.View>

      {/* ANIMATED POPUP MODAL */}
      <Modal
        transparent
        visible={popup.visible}
        animationType="none"
        statusBarTranslucent
        onRequestClose={closePopup}
      >
        <Animated.View style={[styles.modalBackdrop, { opacity: popupOpacity }]}>
          <Animated.View
            style={[
              styles.modalCard,
              {
                borderColor:
                  popup.type === 'success'
                    ? 'rgba(16, 185, 129, 0.35)'
                    : popup.type === 'error'
                      ? 'rgba(239, 68, 68, 0.35)'
                      : 'rgba(255, 107, 0, 0.35)',
                transform: [{ scale: popupScale }],
              },
            ]}
          >
            <View
              style={[
                styles.modalIconBadge,
                {
                  backgroundColor:
                    popup.type === 'success'
                      ? 'rgba(16, 185, 129, 0.14)'
                      : popup.type === 'error'
                        ? 'rgba(239, 68, 68, 0.14)'
                        : 'rgba(255, 107, 0, 0.14)',
                },
              ]}
            >
              <Ionicons
                name={
                  popup.type === 'success'
                    ? 'checkmark-circle'
                    : popup.type === 'error'
                      ? 'alert-circle'
                      : 'information-circle'
                }
                size={36}
                color={
                  popup.type === 'success'
                    ? '#10B981'
                    : popup.type === 'error'
                      ? '#EF4444'
                      : '#FF6B00'
                }
              />
            </View>

            <Text style={styles.modalTitle}>{popup.title}</Text>
            <Text style={styles.modalMessage}>{popup.message}</Text>

            <TouchableOpacity
              style={[
                styles.modalButton,
                {
                  backgroundColor:
                    popup.type === 'success'
                      ? '#10B981'
                      : popup.type === 'error'
                        ? '#EF4444'
                        : '#FF6B00',
                },
              ]}
              activeOpacity={0.85}
              onPress={closePopup}
            >
              <Text style={styles.modalButtonText}>{popup.buttonText}</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </Modal>
    </View>
  );
};


// =============================================================
// STYLES
// =============================================================

const styles = StyleSheet.create({

  mainContainer: {
    flex: 1,
    backgroundColor: '#050B14',
  },

  backButton: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    alignSelf: 'flex-start',
  },

  contentWrapper: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 25,
    marginTop: 10,
  },


  // -----------------------------------------------------------
  // Titles
  // -----------------------------------------------------------

  titleSection: {
    alignItems: 'center',
    marginBottom: 40,
  },

  mainTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 12,
  },

  subtitle: {
    fontSize: 15,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '500',
  },


  // -----------------------------------------------------------
  // Upload
  // -----------------------------------------------------------

  middleSection: {
    flex: 1,
    justifyContent: 'center',
  },

  uploadBox: {
    backgroundColor: 'rgba(14, 22, 41, 0.6)',
    borderWidth: 2,
    borderColor: '#1E293B',
    borderStyle: 'dashed',
    borderRadius: 20,
    paddingVertical: 40,
    alignItems: 'center',
    marginBottom: 30,
  },

  uploadBoxDisabled: {
    opacity: 0.7,
  },

  iconCircle: {
    width: 60,
    height: 60,
    backgroundColor:
      'rgba(255, 107, 0, 0.1)',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },

  uploadText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FF6B00',
    marginBottom: 8,
  },

  formatText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },


  // -----------------------------------------------------------
  // Divider
  // -----------------------------------------------------------

  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },

  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#1E293B',
  },

  orText: {
    color: '#64748B',
    paddingHorizontal: 15,
    fontSize: 14,
    fontWeight: '500',
  },


  // -----------------------------------------------------------
  // LinkedIn
  // -----------------------------------------------------------

  linkedinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0E1629',
    borderWidth: 1,
    borderColor: '#1E293B',
    borderRadius: 16,
    paddingVertical: 16,
    gap: 10,
  },

  linkedinText: {
    color: '#0A66C2',
    fontSize: 16,
    fontWeight: '700',
  },


  // -----------------------------------------------------------
  // Bottom
  // -----------------------------------------------------------

  bottomText: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 15, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#0E1629',
    borderRadius: 24,
    borderWidth: 1.5,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    elevation: 18,
  },
  modalIconBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  modalMessage: {
    fontSize: 14,
    color: '#94A3B8',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
  },
  modalButton: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

});

export default ResumeUploadScreen;