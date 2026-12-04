(function () {
  "use strict";

  var messages = JSON.parse(document.getElementById("json-formatter-runtime").dataset.messages);
  window.CodingToolsJsonMessages = messages;
  var input = document.getElementById("input-editor");
  var output = document.getElementById("output-editor");
  var inputLines = document.getElementById("input-line-numbers");
  var outputLines = document.getElementById("output-line-numbers");
  var generate = document.getElementById("btn-generate");
  var copy = document.getElementById("btn-copy");
  var download = document.getElementById("btn-download");
  var statusMessage = document.getElementById("status-message");
  var statusDot = document.getElementById("status-dot");
  var statusText = document.getElementById("status-text");
  var characterCount = document.getElementById("char-count");
  var lineCount = document.getElementById("line-count");
  var indentSelect = document.getElementById("json-indent");
  var demoInput = null;
  statusMessage.setAttribute("role", "status");

  function getIndent() {
    var value = indentSelect ? indentSelect.value : "2";
    if (value === "tab") return "\t";
    return Number(value) === 4 ? 4 : 2;
  }

  // The textarea stays selectable and provides the accessible text, clipboard and download.
  var colors = document.createElement("pre");
  colors.className = "json-colors";
  colors.setAttribute("aria-hidden", "true");
  colors.hidden = true;
  var tokens = document.createElement("code");
  colors.append(tokens);
  output.before(colors);
  output.wrap = "off";

  function syncColors() {
    tokens.style.transform = "translate(" + -output.scrollLeft + "px, " + -output.scrollTop + "px)";
  }
  output.addEventListener("scroll", syncColors);

  function colorOutput(value) {
    // Many thousands of spans would slow down large files. Keep the full plain result for those.
    colors.hidden = !value || value.length > 65536;
    tokens.replaceChildren();
    if (colors.hidden) return;
    var fragment = document.createDocumentFragment();
    var end = 0;
    var pattern = /("(?:[^"\\]|\\.)*")|\b(true|false)\b|\b(null)\b|(-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    for (var match of value.matchAll(pattern)) {
      if (match.index > end) {
        fragment.append(document.createTextNode(value.slice(end, match.index)));
      }
      var span = document.createElement("span");
      end = match.index + match[0].length;
      if (match[1] !== undefined) {
        span.className = value[end] === ":" ? "json-key" : "json-string";
      } else if (match[2] !== undefined) {
        span.className = "json-boolean";
      } else if (match[3] !== undefined) {
        span.className = "json-null";
      } else {
        span.className = "json-number";
      }
      span.textContent = match[0];
      fragment.append(span);
    }
    if (end < value.length) {
      fragment.append(document.createTextNode(value.slice(end)));
    }
    tokens.append(fragment);
    syncColors();
  }

  function setOutput(value) {
    output.value = value;
    colorOutput(value);
    copy.disabled = download.disabled = !value;
    characterCount.textContent = ToolCommon.pluralise(value.length, window.I18N.charSingular, window.I18N.charPlural);
    lineCount.textContent = ToolCommon.pluralise(value ? ToolCommon.countLines(value) : 0, window.I18N.lineSingular, window.I18N.linePlural);
    ToolCommon.updateLineNumbers(output, outputLines);
  }

  function run() {
    try {
      setOutput(ToolCommon.formatJson(input.value, getIndent(), messages));
    } catch (error) {
      setOutput("");
      input.setAttribute("aria-invalid", "true");
      ToolCommon.updateStatus(statusMessage, statusDot, statusText, "invalid", error.message);
      return;
    }
    input.removeAttribute("aria-invalid");
    ToolCommon.updateStatus(statusMessage, statusDot, statusText, "valid", messages.success);
    if (input.value !== demoInput) ToolCommon.trackToolSuccess("json_format");
  }

  function clearResult() {
    input.removeAttribute("aria-invalid");
    ToolCommon.updateStatus(statusMessage, statusDot, statusText, "idle", "");
    setOutput("");
  }

  generate.addEventListener("click", run);
  if (indentSelect) {
    indentSelect.addEventListener("change", function () {
      if (input.value.trim()) run();
    });
  }
  input.addEventListener("input", function () {
    demoInput = null;
    clearResult();
  });
  document.querySelectorAll("[data-json-example]").forEach(function (button) {
    button.addEventListener("click", function () {
      var textMode = document.querySelector('input[name="single-input-source"][value="text"]');
      if (textMode && !textMode.checked) textMode.click();
      input.value = button.dataset.jsonExample;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      demoInput = input.value;
      run();
      input.focus();
    });
  });
  document.getElementById("btn-clear").addEventListener("click", function () {
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  });
  copy.addEventListener("click", function () { ToolCommon.copyOutput(output, copy); });
  download.addEventListener("click", function () { ToolCommon.downloadOutput(output, "result.json"); });
  ToolCommon.initInputLineNumbers(input, inputLines);
  ToolCommon.initScrollSync(input, inputLines);
  ToolCommon.initScrollSync(output, outputLines);
  ToolCommon.initTabKey(input, inputLines);
  ToolCommon.initExampleCopy();
  ToolCommon.initKeyboardShortcut(generate);
  setOutput("");
})();
