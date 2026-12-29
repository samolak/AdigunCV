// Demo coach: rules, not a live AI model. It explains and asks; it never gives the solution.
const WORDS = ['forward', 'left', 'right', 'collect', 'on_pearl', 'path_clear', 'print', 'range', 'steps', 'stair', 'total', 'number', 'message', 'return', 'while'];
function near(a, b) {
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; }
  return p[b.length];
}
function explain(why, code) {
  const at = why.line ? ` Look at line ${why.line}.` : '', lines = stripPy(code).split('\n');
  switch (why.k) {
    case 'Bump': return `Bonk! Pip swam into a rock or the edge.${at} Which way was Pip facing just then?`;
    case 'NoPearl': return `Pip tried to collect, but there was no pearl on that square.${at}`;
    case 'TooLong': return 'Pip got dizzy! This code never seems to stop. What would make the loop end?';
    case 'Number': return `forward( ) needs a whole number, like forward(2).${at}`;
    case 'NoBrackets': return `Line ${why.line} names a command but does not run it. Commands need brackets at the end: ( )`;
    case 'PearlsLeft': return `Good swimming! ${why.n === 1 ? 'One pearl was' : why.n + ' pearls were'} left behind.`;
    case 'NotHome': return why.still ? 'Pip did not move. Add a command, then press Run.' : 'All of that worked, but Pip stopped before reaching the nest. What is the next move?';
    case 'Need': return why.word === '=' ? 'That works! Now try it with a variable to hold the number.' : `That works! Now solve it using "${why.word}". That is the new idea in this mission.`;
    case 'Web': return `Still to add: ${why.miss.join(', ')}.`;
    case 'Test': return `I tried ${why.call} and got ${why.got === '' ? 'nothing' : why.got}. Is that what the mission asks for?`;
    case 'NameError': {
      const w = (why.msg.match(/name '(\w+)'/) || [])[1] || '', g = WORDS.filter(x => x !== w).map(x => [near(w.toLowerCase(), x), x]).sort((a, b) => a[0] - b[0])[0];
      return `Python does not know the word "${w}".${g[0] <= 2 ? ` Did you mean "${g[1]}"?` : ' Check the spelling, or create it first.'}${at}`;
    }
  }
  if (/Syntax|Indentation|Token/.test(why.k)) {
    const c = lines.findIndex(l => /^\s*(for|while|if|elif|else|def)\b/.test(l) && !l.trimEnd().endsWith(':'));
    if (c >= 0) return `Line ${c + 1} needs a colon at the end. The colon says "the next lines belong to me".`;
    const b = lines.findIndex(l => l.split('(').length !== l.split(')').length);
    if (b >= 0) return `Brackets come in pairs. Count them on line ${b + 1}.`;
    const e = lines.findIndex((l, i) => l.trimEnd().endsWith(':') && !/^\s/.test(lines.slice(i + 1).find(x => x.trim()) || ''));
    if (e >= 0) return `Nothing is tucked under line ${e + 1} yet. The lines that belong to it start with four spaces.`;
    return `Python could not read this.${at} Check the spaces at the start of the line, the quotes and the brackets.`;
  }
  return `Python stopped with this message: ${why.msg}.${at}`;
}
