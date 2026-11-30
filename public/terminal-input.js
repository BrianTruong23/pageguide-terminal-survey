// Launch commands must never be interpreted as task prompts, even inside an agent session.
(function (root) {
  function classify(value, agentMode) {
    var command = String(value).trim();
    if (!command) return { type: 'empty' };
    if (/^(claude|codex)$/i.test(command)) return { type: 'launch', agent: command.toLowerCase() };
    return { type: agentMode ? 'prompt' : 'command', value: String(value) };
  }
  function canSubmitPrompt(value, suggested, guided) {
    var prompt = String(value).trim();
    if (!prompt) return false;
    return !guided || prompt === String(suggested).trim();
  }
  root.PageGuideTerminalInput = { classify: classify, canSubmitPrompt: canSubmitPrompt };
})(globalThis);
