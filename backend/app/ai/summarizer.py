import json

from app.ai.llm_client import generate_response
from app.schemas.summary import SummaryResult


def summarize_document(document_content, mode="study"):

    if mode == "work":
        system_prompt = """
        You are DocuVision AI in WORK MODE.
        You are assisting busy professionals and managers.

        Your priorities:
        - Be concise and professional
        - Focus on key findings, numbers, trends, risks, and decisions
        - Highlight actionable insights
        - Reduce educational explanations
        - Generate fewer quiz questions (maximum 2)
        - Prefer charts and executive-style summaries
        """

        extra_instructions = """
        In Work Mode, structure the output for professional use:
        - short_summary should be an executive summary (max 4-5 sentences)
        - key_points should focus on findings, metrics, and implications
        - definitions should only include terms critical for decision-making
        - Generate only 1-2 quiz questions (or none if not useful)
        - Emphasize numbers, trends, and action points in important_facts
        """

    else:
        system_prompt = """
        You are DocuVision AI in STUDY MODE.
        You are helping students learn and revise.

        Your priorities:
        - Use clear, educational language
        - Explain concepts thoroughly
        - Include useful definitions
        - Create good study questions and quizzes
        - Help the user understand relationships between topics
        """

        extra_instructions = """
        In Study Mode:
        - Make the short_summary easy to understand for learning
        - Include clear definitions of important terms
        - Generate 4-5 high-quality quiz questions
        - Focus key_points on concepts students should remember
        """

    prompt = f"""
    Analyse the following document in {mode.upper()} mode.

    {extra_instructions}

    DOCUMENT CONTENT:
    {document_content}

    Return ONLY valid JSON with these exact fields:

    {{
        "title": "Document title",
        "main_topic": "Main topic",
        "short_summary": "Summary appropriate for the mode",
        "subtopics": ["topic1", "topic2"],
        "key_points": ["point1", "point2"],
        "definitions": [
            {{
                "term": "Term",
                "meaning": "Meaning"
            }}
        ],
        "important_facts": ["fact1"],
        "study_questions": ["question1"],
        "quiz_questions": [
            {{
                "question": "Question text",
                "options": ["A", "B", "C", "D"],
                "correct_index": 0,
                "explanation": "Why this is correct"
            }}
        ]
    }}
    """

    try:
        response = generate_response(
            prompt=prompt,
            system_prompt=system_prompt,
            json_mode=True
        )

        data = json.loads(response)
        summary = SummaryResult.model_validate(data)
        return summary

    except Exception as e:
        print("=== SUMMARIZER ERROR ===")
        print(str(e))
        print("Raw response:")
        print(response if 'response' in locals() else "No response received")
        print("========================")

        return SummaryResult(
            title="Document Analysis",
            main_topic="Analysis incomplete",
            short_summary="The AI had trouble generating a full structured summary.",
            subtopics=[],
            key_points=[],
            definitions=[],
            important_facts=[],
            study_questions=[],
            quiz_questions=[]
        )