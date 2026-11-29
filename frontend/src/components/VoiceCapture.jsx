import { MicIcon } from "./Icons.jsx";

export default function VoiceCapture({
  transcript,
  onTranscriptChange,
  onParse,
  listening,
  onToggleMic,
  speechSupported,
  voiceError,
  sampleChips,
  onSample,
}) {
  function handleSubmit(event) {
    event.preventDefault();
    onParse();
  }

  return (
    <section className="counter-card voice-card">
      <div className="voice-card-top">
        <div className="voice-copy">
          <span className="section-kicker section-kicker-on-dark">Voice entry</span>
          <h2>Speak the order</h2>
          <p>
            Tap once to listen, tap again to stop. Wispr Flow dictation and
            typed orders land in the same box.
          </p>
        </div>

        <button
          type="button"
          className={`mic-button${listening ? " listening" : ""}${
            speechSupported ? "" : " unsupported"
          }`}
          onClick={onToggleMic}
          disabled={!speechSupported}
          aria-pressed={listening}
          aria-label={listening ? "Stop listening" : "Start listening"}
        >
          <MicIcon size={30} />
          <span>{listening ? "Stop" : "Speak"}</span>
        </button>
      </div>

      <form className="transcript-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="order-transcript">
          Order transcript
        </label>
        <textarea
          id="order-transcript"
          value={transcript}
          onChange={(event) => onTranscriptChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              onParse();
            }
          }}
          placeholder="ek kilo aata 150 ka, ek doodh…"
          rows={3}
          spellCheck="false"
        />

        <div className="transcript-actions">
          <button
            type="submit"
            className="btn btn-amber"
            disabled={!transcript.trim()}
          >
            Add to bill
          </button>
          <button
            type="button"
            className="btn btn-ghost-on-dark"
            onClick={() => onTranscriptChange("")}
            disabled={!transcript}
          >
            Clear
          </button>
          <span className="voice-state" aria-live="polite">
            {listening
              ? "Listening… tap Stop"
              : speechSupported
                ? "Mic ready"
                : "Type or dictate"}
          </span>
        </div>
      </form>

      {!speechSupported ? (
        <p className="voice-note">
          Use Chrome, or dictate or type into the box.
        </p>
      ) : null}

      {voiceError ? (
        <p className="voice-error" role="alert">
          {voiceError}
        </p>
      ) : null}

      <div className="sample-block">
        <span className="sample-label">Quick test</span>
        <div className="sample-chips">
          {sampleChips.map((chip) => (
            <button
              key={chip}
              type="button"
              className="sample-chip"
              onClick={() => onSample(chip)}
              title={chip}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
