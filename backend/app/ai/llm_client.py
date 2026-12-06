
import os

from pathlib import Path
from dotenv import load_dotenv
from groq import Groq


# Load environment variables
BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")


def get_groq_client():

    api_key = os.getenv("GROQ_API_KEY")

    if not api_key:
        raise ValueError(
            "GROQ_API_KEY is missing from the .env file"
        )

    return Groq(api_key=api_key)


def generate_response(prompt, system_prompt=None, json_mode=False):

    client = get_groq_client()

    model = os.getenv(
        "GROQ_MODEL",
        "openai/gpt-oss-120b"
    )

    messages = []

    # Add system instructions if provided
    if system_prompt:
        messages.append({
            "role": "system",
            "content": system_prompt
        })

    messages.append({
        "role": "user",
        "content": prompt
    })

    request_options = {
        "model": model,
        "messages": messages,
        "temperature": 0.3,
        "max_completion_tokens": 3000
    }

    # Request JSON output when needed
    if json_mode:
        request_options["response_format"] = {
            "type": "json_object"
        }

    response = client.chat.completions.create(
        **request_options
    )

    return response.choices[0].message.content
