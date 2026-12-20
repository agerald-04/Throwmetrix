import test from "node:test";
import assert from "node:assert/strict";

// Test prompt templates and helper functions
import {
  THROW_ANALYSIS_SYSTEM_INSTRUCTION,
  THROW_ANALYSIS_PROMPT,
  isSupportedThrow,
  detectThrowDiscipline,
  isCompleteAnalysis,
} from "./geminiService.js";

test("isSupportedThrow correctly classifies throwing analysis vs unsupported videos", () => {
  assert.equal(isSupportedThrow("Event: Discus\nTechnique: Good\n* Cue 1"), true);
  assert.equal(isSupportedThrow("Event: Shot Put"), true);
  assert.equal(
    isSupportedThrow(
      "Unsupported Video: I can only analyze track and field throwing videos (Shot Put, Discus, and Javelin). This video does not appear to show a Shot Put, Discus, or Javelin throw, so I cannot analyze it. Please upload a Shot Put, Discus, or Javelin video."
    ),
    false
  );
  assert.equal(isSupportedThrow(""), false);
  assert.equal(isSupportedThrow(null), false);
});

test("detectThrowDiscipline correctly extracts discipline", () => {
  assert.equal(detectThrowDiscipline("Event: Discus\n* Keep non-throwing arm long."), "Discus");
  assert.equal(detectThrowDiscipline("Event: Shot Put\n* Drive hips."), "Shotput");
  assert.equal(detectThrowDiscipline("Event: Shotput\n* Drive hips."), "Shotput");
  assert.equal(detectThrowDiscipline("Event: Javelin\n* Solid block."), "Javelin");
  assert.equal(detectThrowDiscipline("Unsupported Video: Not track and field"), "Uncategorized");
});

test("isCompleteAnalysis correctly detects truncated vs complete outputs", () => {
  // Truncated responses (the core bug) must return false
  assert.equal(isCompleteAnalysis("Event: Discus"), false);
  assert.equal(isCompleteAnalysis("**Event: Shot Put**"), false);
  assert.equal(isCompleteAnalysis("Event: Javelin\n\nBiomechanics: The athlete"), false);

  // Complete analyses must return true
  const completeAnalysis = `**Event: Discus**

**Biomechanics & Technique Analysis:**
The athlete establishes good rotational acceleration through the center of the ring. However, premature shoulder rotation reduces separation and hip torque at release.

**Coaching Cues:**
* **Keep Discus Back:** Maintain long arm separation until the left foot blocks.
* **Active Center Pivot:** Continuously rotate the right foot on the ball of the foot.
* **Firm Left Block:** Anchor a stiff plant leg to transfer linear speed into release velocity.`;

  assert.equal(isCompleteAnalysis(completeAnalysis), true);

  // Unsupported video message is complete
  assert.equal(
    isCompleteAnalysis(
      "Unsupported Video: I can only analyze track and field throwing videos (Shot Put, Discus, and Javelin)."
    ),
    true
  );
});

test("THROW_ANALYSIS_PROMPT and SYSTEM_INSTRUCTION mandate complete analysis", () => {
  assert.ok(THROW_ANALYSIS_PROMPT.includes("CRITICAL: Do NOT stop after stating the event name"));
  assert.ok(THROW_ANALYSIS_PROMPT.includes("Biomechanics & Technique Analysis"));
  assert.ok(THROW_ANALYSIS_PROMPT.includes("Coaching Cues"));
  assert.ok(THROW_ANALYSIS_SYSTEM_INSTRUCTION.includes("Never terminate after identifying the event"));
});
