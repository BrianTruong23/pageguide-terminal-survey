// Small, dependency-free source highlighter shared by the terminal and evidence pane.
// Source text is always escaped before it becomes HTML.
(function (root) {
  var keywords = new Set('and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try while with yield'.split(' '));
  var builtins = new Set('abs all any bool bytes dict enumerate float int len list map max min open print range repr round set sorted str sum super tuple type zip'.split(' '));
  function escape(value) { return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function span(kind, value) { return '<span class="tok-' + kind + '">' + escape(value) + '</span>'; }
  function highlight(raw) {
    raw = String(raw);
    if (!raw) return '&nbsp;';
    var tokens = /#[^\n]*|(?:[rRuUbBfF]{1,2})?(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(?:0[xob][\da-fA-F_]+|\d[\d_]*(?:\.\d[\d_]*)?)\b|[A-Za-z_]\w*|==|!=|<=|>=|->|\*\*|\/\/|[+\-*\/%=<>|&~^]/g;
    var html = '', previous = 0, match;
    while ((match = tokens.exec(raw))) {
      var value = match[0], index = match.index, kind = '';
      html += escape(raw.slice(previous, index));
      if (value[0] === '#') kind = 'comment';
      else if (/^(?:[rfbu]{1,2})?["']/i.test(value)) kind = 'string';
      else if (/^\d/.test(value)) kind = 'number';
      else if (/^(True|False|None)$/.test(value)) kind = 'literal';
      else if (keywords.has(value)) kind = 'keyword';
      else if (/\bclass\s*$/.test(raw.slice(0, index))) kind = 'type';
      else if (/\bdef\s*$/.test(raw.slice(0, index))) kind = 'function';
      else if (builtins.has(value)) kind = 'builtin';
      else if (/^(self|cls)$/.test(value)) kind = 'self';
      else if (/^[A-Z][A-Za-z0-9_]+$/.test(value)) kind = 'type';
      else if (/^\s*\(/.test(raw.slice(index + value.length))) kind = 'function';
      else if (/^[+\-*\/%=<>|&~^!]/.test(value)) kind = 'operator';
      if (kind === 'string' && /^[rfbu]*f[rfbu]*["']/i.test(value)) {
        html += '<span class="tok-string">' + escape(value).replace(/\{([^{}]+)\}/g, '<span class="tok-interpolation">{$1}</span>') + '</span>';
      } else html += kind ? span(kind, value) : escape(value);
      previous = index + value.length;
    }
    return html + escape(raw.slice(previous));
  }
  root.PageGuideSyntax = { highlight: highlight };
})(globalThis);
