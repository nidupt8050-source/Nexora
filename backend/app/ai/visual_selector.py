import json
from app.ai.llm_client import generate_response
from app.schemas.visualization import VisualizationResult


def select_visualizations(summary):
    summary_content = summary.model_dump_json(indent=2)

    system_prompt = """
    You are the visual intelligence engine of DocuVision AI.

    Analyze the document summary and recommend useful visualizations.
    Return ONLY valid JSON that matches this structure:

    {
      "recommendations": [
        {
          "visual_type": "mind_map" | "bar_chart" | "line_chart" | "pie_chart" | "timeline" | "flowchart",
          "title": "Short title",
          "reason": "Why this visual is useful",
          "description": "What it shows",
          "data": { ... }
        }
      ]
    }

    Data structure rules:

    - For mind_map:
      "data": {
        "nodes": [
          {"id": "1", "label": "Main Topic"},
          {"id": "2", "label": "Subtopic A"}
        ],
        "edges": [
          {"id": "e1-2", "source": "1", "target": "2"}
        ]
      }

    - For bar_chart, line_chart, pie_chart:
      "data": {
        "labels": ["2023", "2024", "2025"],
        "values": [100, 150, 200],
        "unit": "GW"
      }

    Rules:
    - Only recommend visuals that make sense.
    - Prefer a mind_map if there are clear topics and subtopics.
    - Prefer charts only if there are real numbers.
    - Do not invent numbers.
    - Return 1 to 4 recommendations maximum.
    """

    user_prompt = f"""
    Document summary:
    {summary_content}

    Recommend the most useful visualizations and return the JSON.
    """

    response = generate_response(
        prompt=user_prompt,
        system_prompt=system_prompt,
        json_mode=True
    )

    try:
        data = json.loads(response)
        return VisualizationResult.model_validate(data)
    except Exception as e:
        print("Visual selector parsing error:", e)
        print("Raw response:", response)
        # Return empty result so the app doesn't crash
        return VisualizationResult(recommendations=[])