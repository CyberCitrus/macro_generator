// preview.js
// 依赖 core.js 中的部分函数（为了解析宏行，我们把 parseMacroLine 移到这里）

export function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// 解析生成的宏每一行（用于预览高亮和角色名）
export function parseMacroLine(line) {
    const trimmed = line.trim();
    if (!trimmed) return null;

    const waitOnly = trimmed.match(/^<wait\.(\d+(?:\.\d+)?)>$/);
    if (waitOnly) {
        return { type: 'wait', waitSec: parseFloat(waitOnly[1]) };
    }

    const inline = trimmed.match(/^(.*)\s+<wait\.(\d+(?:\.\d+)?)>$/);
    const cmd = inline ? inline[1].trim() : trimmed;
    const waitSec = inline ? parseFloat(inline[2]) : null;

    if (/^\/[^\s]+\s+motion$/.test(cmd)) {
    const actionName = cmd.replace(/^\//, '').replace(/\s+motion.*$/, '');
    return { type: 'motion', actionName, waitSec };
    }
    if (cmd.startsWith('/emote ')) {
        return { type: 'emote', text: cmd.replace(/^\/emote\s+/, ''), waitSec };
    }
    if (cmd.startsWith('/e ')) {
        return { type: 'echo', text: cmd.replace(/^\/e\s+/, ''), waitSec };
    }
    // 聊天频道
    const chatMatch = cmd.match(/^\/(s|y|p|a|fc|l\d|cwl\d)\s+(.*)$/);
    if (chatMatch) {
        let type = 'say';
        if (chatMatch[1] === 'y') type = 'yell';
        else if (chatMatch[1] === 'p') type = 'party';
        else if (chatMatch[1] === 'a') type = 'alliance';
        else if (chatMatch[1] === 'fc') type = 'fc';
        else if (/^l\d$/.test(chatMatch[1]) || /^cwl\d$/.test(chatMatch[1])) type = 'green';
        return { type, text: chatMatch[2], waitSec };
    }
    return { type: 'default', text: cmd, waitSec };
}

export function getPreviewColorClass(type) {
    const map = {
        emote: 'preview-line-emote',
        say: 'preview-line-white',
        yell: 'preview-line-yellow',
        party: 'preview-line-blue',
        alliance: 'preview-line-orange',
        fc: 'preview-line-grayblue',
        green: 'preview-line-green',
        motion: 'preview-line-motion',
        default: 'preview-line-default'
    };
    return map[type] || 'preview-line-default';
}

export function appendPreviewLine(container, text, className) {
    const div = document.createElement('div');
    div.className = `macro-preview-line ${className}`;
    div.textContent = text;
    container.appendChild(div);
    div.scrollIntoView({ block: 'nearest' });
    return div;
}

export async function playMacroPreview(macroText, previewContainer, playerName) {
    if (!macroText) {
        previewContainer.innerHTML = '<div class="loading">请先生成宏</div>';
        return;
    }
    const lines = macroText.split(/\r?\n/);
    previewContainer.innerHTML = '';
    for (const rawLine of lines) {
        const parsed = parseMacroLine(rawLine);
        if (!parsed) continue;
        if (parsed.type === 'wait') {
            await sleep(parsed.waitSec * 1000);
            continue;
        }
        if (parsed.type === 'motion') {
            appendPreviewLine(previewContainer, `（${parsed.actionName}）`, 'preview-line-motion');
            if (parsed.waitSec) await sleep(parsed.waitSec * 1000);
            continue;
        }
        let display = parsed.text || '';
        if (parsed.type === 'emote') {
            display = playerName ? `${playerName} ${display}` : `玩家${display}`;
        }
        appendPreviewLine(previewContainer, display, getPreviewColorClass(parsed.type));
        if (parsed.waitSec) await sleep(parsed.waitSec * 1000);
    }
}