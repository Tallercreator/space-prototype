import * as React from "react";

import { Alert, AlertDescription, AlertTitle } from "@otp/space-ui-kit/alert";
import { Button } from "@otp/space-ui-kit/button";
import { FlashLine24Icon } from "@otp/space-ui-kit/icons/flash-line-24";
import { Typography } from "@otp/space-ui-kit/typography";

import { recruiter } from "./data";
import { Mascot } from "./mascot";

/**
 * Фразы сменяют друг друга, пока документ грузится; первая — из макета.
 * Ни одна не говорит о прогрессе («почти готово»): оффер может открыться после
 * любой фразы, а при долгой загрузке список идёт по кругу.
 */
const PHRASES = [
  "Загружаем для тебя идеальный оффер",
  "Сверяем цифры до копейки",
  "Расставляем запятые по местам",
  "Проверяем, что всё как договаривались",
  "Добавляем немного заботы",
  "Ставим подписи и печати",
  "Разглаживаем уголки документа",
  "Команда уже ждёт тебя",
  "Проверяем каждую строчку",
  "Подбираем самые тёплые слова",
];

/** Сколько держится одна фраза и финальное «Готово». В проде длительность задаёт реальная загрузка. */
const PHRASE_MS = 1600;
const DONE_MS = 1100;
/** Демо долгой загрузки и ошибок начинается с последних фраз, чтобы не ждать весь цикл. */
const TAIL_START = PHRASES.length - 3;
/** Долгая загрузка: ещё столько фраз идёт по кругу с подсказкой про сеть, потом документ открывается. */
const SLOW_STEPS = 6;

/**
 * Figma 940-32783 «Загрузка страницы с пдф»:
 * normal — фразы и сразу документ (940-35154);
 * slow — фразы идут дальше, снизу подсказка проверить сеть (940-32784);
 * error — загрузка сорвалась, можно повторить (940-37523);
 * failed — 429: после нескольких повторов сервер просит подождать, остаётся рекрутер (940-39893).
 */
export type PdfLoadingMode = "normal" | "slow" | "error" | "failed";
type Phase = "phrases" | "slow" | "done" | "error" | "failed";

function phaseAt(step: number, mode: PdfLoadingMode): Phase {
  if (step < PHRASES.length) return "phrases";
  if (mode === "error" || mode === "failed") return mode;
  if (mode === "slow" && step < PHRASES.length + SLOW_STEPS) return "slow";
  return "done";
}

function titleAt(step: number, mode: PdfLoadingMode): string {
  switch (phaseAt(step, mode)) {
    case "phrases":
    case "slow":
      return PHRASES[step % PHRASES.length];
    case "error":
      return "Не получилось загрузить оффер";
    case "failed":
      return "Нужна небольшая пауза";
    case "done":
      return "Всё будет ОТП";
  }
}

const SR_TEXT: Record<Phase, string> = {
  phrases: "Загружаем оффер, это займёт несколько секунд",
  slow: "Загружаем оффер, это займёт несколько секунд",
  error: "Не получилось загрузить оффер. Можно попробовать ещё раз или написать рекрутеру",
  failed: "Слишком много попыток подряд. Условия оффера сохранены, загляни через пару минут или напиши рекрутеру",
  done: "Оффер загружен",
};

function Phrase({ text, leaving }: { text: string; leaving?: boolean }) {
  return (
    <span
      className={`offer-loading__phrase ${leaving ? "offer-loading__phrase--out" : ""}`}
    >
      {text.split(" ").map((word, i) => (
        <span
          key={i}
          className="offer-loading__word"
          style={{ "--i": i } as React.CSSProperties}
        >
          {word}
        </span>
      ))}
    </span>
  );
}

function RecruiterButton() {
  return (
    <Button
      variant="secondary"
      tone="neutral"
      size="medium"
      className="no-underline"
      nativeButton={false}
      render={
        <a
          href={`https://t.me/${recruiter.telegram.replace(/^@/, "")}`}
          target="_blank"
          rel="noreferrer"
        />
      }
    >
      Написать рекрутеру
    </Button>
  );
}

/**
 * Загрузка PDF-оффера: персонаж следит глазами за курсором, под ним полоска
 * прогресса, ниже фразы перелистываются по словам. В конце полоска доходит
 * до конца, персонаж подпрыгивает, и открывается документ.
 */
export function PdfLoading({
  mode = "normal",
  onDone,
  onRetry,
}: {
  mode?: PdfLoadingMode;
  onDone: () => void;
  onRetry: () => void;
}) {
  const start = mode === "normal" ? 0 : TAIL_START;
  const [step, setStep] = React.useState(start);
  const [hintClosed, setHintClosed] = React.useState(false);
  const phase = phaseAt(step, mode);
  const failed = phase === "error" || phase === "failed";

  React.useEffect(() => {
    if (failed) return;
    const id = window.setTimeout(
      () => (phase === "done" ? onDone() : setStep((s) => s + 1)),
      phase === "done" ? DONE_MS : PHRASE_MS,
    );
    return () => window.clearTimeout(id);
  }, [step, phase, failed, onDone]);

  return (
    <div
      className={`offer-loading offer-loading--${phase} grid justify-items-center gap-spacing-exxxs text-center`}
      style={
        {
          "--offer-loading-ms": `${PHRASES.length * PHRASE_MS}ms`,
          "--offer-loading-skip": `${-start * PHRASE_MS}ms`,
        } as React.CSSProperties
      }
    >
      {/* Скринридеру — одно спокойное сообщение на состояние, а не десять сменяющихся фраз. */}
      <span className="offer-loading__sr" role={failed ? "alert" : "status"}>
        {SR_TEXT[phase]}
      </span>

      <Mascot mood={phase === "done" ? "happy" : failed ? "sad" : "watching"} />

      <div className="grid justify-items-center gap-spacing-xxxl">
        {failed ? null : (
          <div className="offer-loading__bar" aria-hidden="true">
            <span className="offer-loading__progress" />
          </div>
        )}
        <div className="grid justify-items-center gap-spacing-lg">
          <Typography.Heading.OneM as="div" className="offer-loading__stage" aria-hidden="true">
            {step > start ? (
              <Phrase key={`out-${step}`} text={titleAt(step - 1, mode)} leaving />
            ) : null}
            <Phrase key={`in-${step}`} text={titleAt(step, mode)} />
          </Typography.Heading.OneM>
          {phase === "error" ? (
            <Typography.Body.TwoR key="error" color="secondary" className="offer-loading__note">
              Такое бывает. Условия оффера сохранены и{"\u00a0"}не{"\u00a0"}изменятся{"\u00a0"}— попробуй открыть его ещё раз
            </Typography.Body.TwoR>
          ) : phase === "failed" ? (
            <Typography.Body.TwoR key="failed" color="secondary" className="offer-loading__note">
              Слишком много попыток подряд{"\u00a0"}— система просит подождать. Условия оффера сохранены,
              загляни через пару минут
            </Typography.Body.TwoR>
          ) : (
            <Typography.Body.TwoR color="secondary" aria-hidden="true">
              Обычно это занимает несколько секунд
            </Typography.Body.TwoR>
          )}
        </div>
        {failed ? (
          <div className="offer-loading__actions flex flex-wrap justify-center gap-spacing-lg">
            <RecruiterButton />
            {phase === "error" ? (
              <Button tone="neutral" size="medium" onClick={onRetry}>
                Попробовать ещё раз
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      {phase === "slow" && !hintClosed ? (
        <Alert
          className="offer-loading__hint text-left"
          status="neutral"
          icon={<FlashLine24Icon aria-hidden="true" />}
          closeLabel="Закрыть подсказку"
          onClose={() => setHintClosed(true)}
        >
          <AlertTitle>Проверь подключение к сети</AlertTitle>
          <AlertDescription>Кажется, страница грузится дольше обычного</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
