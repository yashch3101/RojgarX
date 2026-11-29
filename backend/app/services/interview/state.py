from dataclasses import dataclass, field


MAX_INTERVIEW_QUESTIONS = 10
INITIAL_INTERVIEW_QUESTIONS = 6


@dataclass
class InterviewState:

    session_id: str

    status: str = "created"

    current_question_number: int = 0

    current_category: str | None = None

    technical_count: int = 0

    communication_count: int = 0

    behavioral_count: int = 0

    problem_solving_count: int = 0

    strong_answers: int = 0

    weak_answers: int = 0

    scores: list[float] = field(
        default_factory=list
    )

    should_continue: bool = True

    adaptive_round_started: bool = False

    warning_count: int = 0

    cheating_penalty: float = 0.0

    @property
    def total_questions(self) -> int:

        return self.current_question_number

    @property
    def max_questions_reached(self) -> bool:

        return (
            self.current_question_number
            >= MAX_INTERVIEW_QUESTIONS
        )

    @property
    def initial_round_completed(self) -> bool:

        return (
            self.current_question_number
            >= INITIAL_INTERVIEW_QUESTIONS
        )

    @property
    def average_score(self) -> float:

        if not self.scores:
            return 0.0

        return round(
            sum(self.scores)
            / len(self.scores),
            2,
        )

    def record_question(
        self,
        category: str,
    ) -> None:

        self.current_question_number += 1

        self.current_category = category

        if category == "technical":
            self.technical_count += 1

        elif category == "communication":
            self.communication_count += 1

        elif category == "behavioral":
            self.behavioral_count += 1

        elif category == "problem_solving":
            self.problem_solving_count += 1

    def record_answer(
        self,
        score: float,
    ) -> None:

        score = float(score)

        self.scores.append(
            score
        )

        # Scores are 0-100.
        if score >= 70:
            self.strong_answers += 1

        elif score < 50:
            self.weak_answers += 1

    def record_warning(
        self,
        penalty: float = 0.0,
    ) -> None:

        self.warning_count += 1

        self.cheating_penalty += (
            penalty
        )

    def can_continue(self) -> bool:

        if self.max_questions_reached:
            return False

        if not self.initial_round_completed:
            return True

        # Strong candidate can finish,
        # otherwise adaptive round continues.
        if (
            self.strong_answers >= 5
        ):
            return False

        return True