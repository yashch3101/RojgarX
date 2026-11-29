import os

from dotenv import load_dotenv
from groq import Groq

load_dotenv()


class TranscriptionError(Exception):
    pass


def transcribe_audio(
    file_path: str,
    language: str | None = None,
) -> str:

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise TranscriptionError(
            "GROQ_API_KEY is not configured"
        )

    try:
        client = Groq(api_key=api_key)

        with open(file_path, "rb") as audio_file:

            transcription = client.audio.transcriptions.create(
                file=audio_file,
                model="whisper-large-v3-turbo",
                response_format="json",
                language=language,
                temperature=0.0,
            )

        text = transcription.text.strip()

        if not text:
            raise TranscriptionError(
                "No speech detected in audio"
            )

        return text

    except TranscriptionError:
        raise

    except Exception as exc:
        raise TranscriptionError(
            f"Speech transcription failed: {exc}"
        )