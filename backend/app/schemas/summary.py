
from pydantic import BaseModel, Field


class Definition(BaseModel):
    term: str = Field(description="The important term")
    meaning: str = Field(description="A simple explanation of the term")


class QuizQuestion(BaseModel):
    question: str = Field(description="The quiz question")
    options: list[str] = Field(description="List of 4 answer options")
    correct_index: int = Field(description="Index of the correct option (0-3)")
    explanation: str = Field(description="Short explanation of the correct answer")


class SummaryResult(BaseModel):
    title: str = Field(description="A suitable title for the document")
    main_topic: str = Field(description="The main subject of the document")
    short_summary: str = Field(description="A clear summary of the document")
    subtopics: list[str] = Field(description="The important subtopics discussed")
    key_points: list[str] = Field(description="The most important points to remember")
    definitions: list[Definition] = Field(description="Important terms and their meanings")
    important_facts: list[str] = Field(description="Important facts and figures")
    study_questions: list[str] = Field(description="Open-ended questions")
    quiz_questions: list[QuizQuestion] = Field(default_factory=list,description="Multiple-choice quiz questions")