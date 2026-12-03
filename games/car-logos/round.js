export const ROUND_MS = 60_000;
export const FEEDBACK_MS = 600;

export function formatTime(ms) {
  return `00:${String(Math.ceil(Math.max(0, ms) / 1000)).padStart(2, "0")}`;
}

export function createRound(nextQuestion, now = Date.now) {
  const deadline = now() + ROUND_MS;
  let question = nextQuestion();
  let feedback = null;
  let correct = 0;
  let answered = 0;

  function remaining() {
    return Math.max(0, deadline - now());
  }

  return {
    remaining,
    get question() { return question; },
    get feedback() { return feedback; },
    get correct() { return correct; },
    get answered() { return answered; },
    answer(slug, presentedQuestion) {
      if (!remaining() || feedback || presentedQuestion !== question || !question.options.some((option) => option.slug === slug)) {
        return null;
      }
      const isCorrect = question.correct.slug === slug;
      answered += 1;
      if (isCorrect) correct += 1;
      feedback = { slug, isCorrect };
      return feedback;
    },
    advance() {
      if (!remaining() || !feedback) return false;
      question = nextQuestion();
      feedback = null;
      return true;
    },
    result() {
      if (remaining()) return null;
      return { correct, answered, accuracy: answered ? Math.round(100 * correct / answered) : 0 };
    },
  };
}
