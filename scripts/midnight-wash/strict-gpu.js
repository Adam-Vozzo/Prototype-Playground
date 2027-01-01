// Put into the page before anything else, this makes a forgiving graphics driver behave like a phone's. GLSL leaves some sums undefined (a negative number
// to a power, the root of a negative number, a vector of no length made one long) and Apple's chips answer "not a number", which spreads and comes out black.
// Here they do that too. With window.__mark set first, every dot where it happened is painted far brighter than anything in the game instead, so it can be counted:
// the game's own clamps may hide a broken sum as plain black. Used by test-strict.mjs.
(() => {
  const T = ['float', 'vec2', 'vec3', 'vec4'], names = ['pow', 'sqrt', 'inversesqrt', 'log', 'log2', 'asin', 'acos', 'normalize', 'atan'], nan = (f) => `strict_nan(${names.indexOf(f) + 1}.0)`; window.__sums = names;
  const each = (t, f) => (t === 'float' ? f('') : `${t}(${[...'xyzw'].slice(0, +t[3]).map((c) => f('.' + c)).join(', ')})`);
  const one = (name, test, call) => T.map((t) => `${t} strict_${name}(${t} a) { return ${each(t, (c) => `(${test(`a${c}`)} ? ${nan(name)} : ${call}(a${c}))`)}; }`).join('\n');
  const head = [
    'float strict_bad = 0.0; float strict_nan(float which) { strict_bad = which; return uintBitsToFloat(0x7fc00000u); }',
    ...T.map((t) => `${t} strict_pow(${t} a, ${t} b) { return ${each(t, (c) => `(a${c} < 0.0 || (a${c} == 0.0 && b${c} <= 0.0) ? ${nan('pow')} : pow(a${c}, b${c}))`)}; }`),
    one('sqrt', (a) => `${a} < 0.0`, 'sqrt'), one('inversesqrt', (a) => `${a} <= 0.0`, 'inversesqrt'), one('log', (a) => `${a} <= 0.0`, 'log'), one('log2', (a) => `${a} <= 0.0`, 'log2'),
    one('asin', (a) => `abs(${a}) > 1.0`, 'asin'), one('acos', (a) => `abs(${a}) > 1.0`, 'acos'),
    ...['vec2', 'vec3', 'vec4'].map((t) => `${t} strict_normalize(${t} a) { return dot(a, a) == 0.0 ? ${t}(${nan('normalize')}) : normalize(a); }`),
    'float strict_atan(float a) { return atan(a); } float strict_atan(float a, float b) { return a == 0.0 && b == 0.0 ? ' + nan('atan') + ' : atan(a, b); } vec2 strict_atan(vec2 a) { return atan(a); } vec3 strict_atan(vec3 a) { return atan(a); }',
  ].join('\n');
  const P = WebGL2RenderingContext.prototype, was = P.shaderSource; window.__strict = 0;
  P.shaderSource = function (sh, src) {
    if (this.getShaderParameter(sh, this.SHADER_TYPE) === this.FRAGMENT_SHADER) {
      const body = src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' ').replace(new RegExp(`(?<![\\w.])(${names.join('|')})(?=\\s*\\()`, 'g'), 'strict_$1'), at = body.match(/^(?:\s*(?:#[^\n]*|precision[^;]*;|\s*)\n?)*/)[0].length;
      // three.js and our raw shaders both start with #version, #defines and a precision: the helpers go in right after the last of those.
      const cut = Math.max(at, body.lastIndexOf('precision ') < 0 ? 0 : body.indexOf(';', body.search(/precision\s+highp\s+float/)) + 1); src = body.slice(0, cut) + '\n' + head + '\n' + body.slice(cut); window.__strict++;
      const out = src.match(/(?:layout\s*\(\s*location\s*=\s*0\s*\)\s*)?\bout\s+(?:highp\s+|mediump\s+)?vec4\s+(\w+)/);
      if (window.__mark && out) src = src.replace(/void\s+main\s*\(\s*(?:void)?\s*\)/, 'void strict_main()') + `\nvoid main() { strict_main(); if (strict_bad > 0.0) ${out[1]} = vec4(60000.0, strict_bad * 1000.0, 0.0, 1.0); }\n`;
    }
    return was.call(this, sh, src);
  };
})();
