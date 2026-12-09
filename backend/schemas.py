from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    role: str = Field(
        ...,
        min_length=1,
        max_length=30,
    )
    content: str = Field(
        ...,
        min_length=1,
        max_length=4000,
    )


class ChatRequest(BaseModel):
    message: str = Field(
        ...,
        min_length=1,
        max_length=2000,
    )

    history: list[ChatMessage] = Field(
        default_factory=list
    )

    responseStyle: str = Field(
        default="balanced",
        max_length=30,
    )


class Source(BaseModel):
    document: str
    page: int | None = None
    title: str | None = None
    excerpt: str | None = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[Source] = Field(
        default_factory=list
    )
    supported: bool
    status: str