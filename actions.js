// actions.js
// 负责加载 emotes.json，渲染动作按钮，支持搜索插入

let actionMap = {};
let allActionNames = [];
let actionDataLoaded = false;

const emoteListDiv = document.getElementById('emoteList');
const emoteSearchInput = document.getElementById('emoteSearch');
const emoteSearchResultsDiv = document.getElementById('emoteSearchResults');

function renderEmoteButtons(targetElement, names, emptyMessage) {
    if (!names.length) {
        targetElement.innerHTML = `<div class="loading">${emptyMessage}</div>`;
        return;
    }
    const buttonsHtml = names.map(name => `<button data-emote="${name}">${name}</button>`).join('');
    targetElement.innerHTML = buttonsHtml;
    targetElement.querySelectorAll('button').forEach(btn => {
        btn.addEventListener('click', () => {
            const emoteName = btn.getAttribute('data-emote');
            insertEmoteToInput(emoteName);
        });
    });
}

function insertEmoteToInput(emoteName) {
    const rawTextEl = document.getElementById('rawText');
    const start = rawTextEl.selectionStart;
    const end = rawTextEl.selectionEnd;
    const text = rawTextEl.value;
    const insertText = `/${emoteName} `;
    const newText = text.substring(0, start) + insertText + text.substring(end);
    rawTextEl.value = newText;
    rawTextEl.setSelectionRange(start + insertText.length, start + insertText.length);
    rawTextEl.focus();
}

export function populateEmoteList() {
    if (!actionDataLoaded) {
        if (emoteListDiv) emoteListDiv.innerHTML = '<div class="loading">加载动作库中...</div>';
        return;
    }
    if (!allActionNames.length) {
        if (emoteListDiv) emoteListDiv.innerHTML = '<div class="loading">暂无动作数据</div>';
        return;
    }
    renderEmoteButtons(emoteListDiv, allActionNames, '暂无动作数据');
}

export function renderEmoteSearchResults(searchText = '') {
    if (!emoteSearchResultsDiv) return;
    if (!actionDataLoaded) {
        emoteSearchResultsDiv.innerHTML = '<div class="loading">加载动作库中...</div>';
        return;
    }
    const query = searchText.trim();
    if (query === '') {
        emoteSearchResultsDiv.innerHTML = '<div class="loading">输入关键词后显示搜索结果</div>';
        return;
    }
    const lower = query.toLowerCase();
    const filtered = allActionNames.filter(name => name.toLowerCase().includes(lower));
    if (!filtered.length) {
        emoteSearchResultsDiv.innerHTML = '<div class="loading">😢 没有找到匹配的动作</div>';
        return;
    }
    renderEmoteButtons(emoteSearchResultsDiv, filtered, '😢 没有找到匹配的动作');
}

export async function loadActionData() {
    try {
        const response = await fetch('emotes.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        actionMap = data || {};
        allActionNames = Object.keys(actionMap).sort();
        actionDataLoaded = true;
        populateEmoteList();
        if (emoteSearchInput) renderEmoteSearchResults(emoteSearchInput.value);
    } catch (error) {
        actionDataLoaded = true;
        allActionNames = [];
        if (emoteListDiv) emoteListDiv.innerHTML = '<div class="loading">动作库加载失败</div>';
        if (emoteSearchResultsDiv) emoteSearchResultsDiv.innerHTML = '<div class="loading">动作库加载失败</div>';
        console.error('emotes.json 加载失败:', error);
    }
}

// 如果存在搜索框，绑定事件
if (emoteSearchInput) {
    emoteSearchInput.addEventListener('input', (e) => renderEmoteSearchResults(e.target.value));
}