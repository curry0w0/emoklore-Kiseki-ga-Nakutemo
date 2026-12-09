const inputText = document.querySelector('#inputText');
const outputText = document.querySelector('#outputText');
const convertButton = document.querySelector('#convertButton');
const copyButton = document.querySelector('#copyButton');
const clearButton = document.querySelector('#clearButton');
const inputLines = document.querySelector('#inputLines');
const outputLines = document.querySelector('#outputLines');
const resultCount = document.querySelector('#resultCount');
const resultMessage = document.querySelector('#resultMessage');
const toast = document.querySelector('#toast');

let toastTimer;

function countLines(text) {
  return text ? text.split(/\r?\n/).length : 0;
}

function updateLineCount(element, text) {
  element.textContent = `${countLines(text)} 行`;
}

function transformText(text) {
  let count = 0;
  const parts = text.split(/(\r?\n)/);
  const result = parts
    .map((line, index) => {
      if (index % 2 === 1 || line.includes('〈∞共鳴〉')) {
        return line;
      }

      const dm = line.match(/^(\s*)(\d+)DM<=([^\s〈]+)/);
      if (!dm) return line;

      const [prefix, indent, level, target] = dm;
      const suffix = line.slice(prefix.length);
      const isBaseSkill = line.includes('〈＊');
      if (isBaseSkill && level !== '1') {
        return line;
      }

      count += 1;
      if (isBaseSkill) return `${indent}{補正}DM<=${target}${suffix}`;

      const converted = level === '0'
        ? `${indent}{補正}DM<=(${target}+1)${suffix}`
        : `${indent}(${level}+{補正})DM<=${target}${suffix}`;

      const specialty = suffix.match(/^\s*〈(専門知識|業界|武術|★奥義|★射撃|技巧|芸術|操縦)(?:（([^〈〉]*)）|\(([^〈〉]*)\))〉/);
      const specialtyName = specialty && (specialty[2] ?? specialty[3]).trim();
      if (!specialtyName || !/^[+-]?\d+$/.test(target)) return converted;

      const initialTarget = Number(target) - Number(level);
      const lineBreak = parts[index + 1] ?? parts[index - 1] ?? '\n';
      return `${converted}${lineBreak}${indent}{補正}DM<=(${initialTarget}+1) 〈${specialty[1]}〉`;
    })
    .join('');
  return { result, count };
}

function showToast(message) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 1800);
}

function convert() {
  if (!inputText.value) {
    outputText.value = '';
    resultCount.textContent = '変換 0 件';
    resultMessage.textContent = '入力テキストを貼り付けてください';
    copyButton.disabled = true;
    updateLineCount(outputLines, '');
    inputText.focus();
    return;
  }

  const { result, count } = transformText(inputText.value);
  outputText.value = result;
  resultCount.textContent = `変換 ${count} 件`;
  resultMessage.textContent = count ? '変換が完了しました' : '対象の行はありませんでした';
  copyButton.disabled = false;
  updateLineCount(outputLines, result);
  showToast(count ? `${count} 件を変換しました` : '対象の行はありませんでした');
}

async function copyResult() {
  if (!outputText.value) return;

  try {
    await navigator.clipboard.writeText(outputText.value);
  } catch {
    outputText.select();
    document.execCommand('copy');
    window.getSelection()?.removeAllRanges();
  }

  const originalLabel = copyButton.querySelector('span').textContent;
  copyButton.querySelector('span').textContent = 'コピーしました';
  showToast('変換結果をコピーしました');
  window.setTimeout(() => {
    copyButton.querySelector('span').textContent = originalLabel;
  }, 1600);
}

inputText.addEventListener('input', () => {
  updateLineCount(inputLines, inputText.value);
  resultMessage.textContent = '';
});
convertButton.addEventListener('click', convert);
copyButton.addEventListener('click', copyResult);
clearButton.addEventListener('click', () => {
  inputText.value = '';
  outputText.value = '';
  resultCount.textContent = '変換 0 件';
  resultMessage.textContent = '';
  copyButton.disabled = true;
  updateLineCount(inputLines, '');
  updateLineCount(outputLines, '');
  inputText.focus();
});

inputText.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') convert();
});
