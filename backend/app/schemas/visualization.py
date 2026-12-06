
from typing import Literal
from pydantic import BaseModel, Field


class VisualRecommendation(BaseModel):

    visual_type: Literal[
        "mind_map",
        "bar_chart",
        "line_chart",
        "pie_chart",
        "timeline",
        "flowchart",
        "map",
        "illustration"
    ]

    title: str = Field(
        description="A short title for the visual"
    )

    reason: str = Field(
        description="Why this visual helps explain the document"
    )

    description: str = Field(
        description="What the visual should communicate"
    )

    data: dict = Field(
        description="Structured information needed to create the visual"
    )


class VisualizationResult(BaseModel):

    recommendations: list[VisualRecommendation]
