// core.js
// 纯函数，不操作 DOM，只负责数据转换

export function splitLines(text) {
    return text ? text.split(/\r?\n/) : [];
}

export function parseLineWithOptionalWait(line, useAutoWait, defaultWaitSec) {
    if (useAutoWait) {
        return { content: line, waitSec: defaultWaitSec };
    }
    const match = line.match(/^(.*?)(?:\s+(\d+(?:\.\d+)?))$/);
    if (match && match[1].trim()) {
        return { content: match[1].trim(), waitSec: parseFloat(match[2]) };
    }
    return { content: line, waitSec: null };
}

export function getActionInfo(line) {
    const match = line.trim().match(/^\/([^\s]+)(?:\s+(.*))?$/);
    if (!match) return { isAction: false };
    return {
        isAction: true,
        actionName: match[1],
        description: (match[2] || '').trim()
    };
}

export function pushLineWithWait(lines, text, waitSec, waitOnNewLine) {
    if (waitSec === null) {
        lines.push(text);
    } else if (waitOnNewLine) {
        lines.push(text);
        lines.push(`<wait.${waitSec}>`);
    } else {
        lines.push(`${text} <wait.${waitSec}>`);
    }
}

export function generateMacroFromLines(lines, options) {
    const { useAutoWait, defaultWaitSec, waitOnNewLine, chatCmd } = options;
    const output = [];
    for (let line of lines) {
        line = line.trim();
        if (!line) continue;
        const { content, waitSec } = parseLineWithOptionalWait(line, useAutoWait, defaultWaitSec);
        const { isAction, actionName, description } = getActionInfo(content);
        if (isAction) {
            const wait = waitSec !== null ? waitSec : null;
            const motionLine = `/${actionName} motion` + (wait !== null ? ` <wait.${wait}>` : '');
            if (description) {
                output.push(`/emote ${description}`);
                output.push(motionLine);
            } else {
                output.push(motionLine);
            }
        } else {
            pushLineWithWait(output, `${chatCmd} ${content}`, waitSec, waitOnNewLine);
        }
    }
    return output;
}

export function getLineUnits(line, useAutoWait, defaultWaitSec, waitOnNewLine) {
    const { content } = parseLineWithOptionalWait(line, useAutoWait, defaultWaitSec);
    if (!content) return 0;
    const { isAction, description } = getActionInfo(content);
    if (!waitOnNewLine) return 1;
    if (isAction) return description === '' ? 1 : 2;
    const hasWait = parseLineWithOptionalWait(line, useAutoWait, defaultWaitSec).waitSec !== null;
    return (useAutoWait || hasWait) ? 2 : 1;
}