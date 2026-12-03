/**
 * 模型调用适配层。
 *
 * DSH 里调用模型的唯一受支持路径是 `ctx.llm.stream()`。第三方插件无法
 * import 官方包（`BlockAssembler` 在 `@deepseek-ai/dsh-llm` 里），所以这里
 * 直接消费流式 chunk：只累加文本，其余事件忽略。
 */
export function createLlm({ ctx, config = {} }) {
  function selectionFor(agent) {
    const current = agent?.model?.current?.();
    if (current?.provider && current?.model) {
      return {
        provider: current.provider,
        model: current.model,
        reasoningEffort: current.reasoningEffort,
      };
    }
    if (config.provider && config.model) {
      return { provider: config.provider, model: config.model };
    }
    return null;
  }

  async function complete({ agent, system, user, signal, timeoutMs = 30000 }) {
    const selection = selectionFor(agent);
    if (!selection) {
      throw new Error('无法确定要使用的模型：请在插件 config 里填写 provider 和 model');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;

    let text = '';
    let finish;
    try {
      for await (const chunk of ctx.llm.stream({
        provider: selection.provider,
        model: selection.model,
        reasoningEffort: selection.reasoningEffort,
        system,
        messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
        signal: combined,
        purpose: 'moodtune',
      })) {
        if (chunk.type === 'text-delta') text += chunk.text;
        else if (chunk.type === 'finish') finish = chunk;
      }
    } finally {
      clearTimeout(timer);
    }

    const reason = finish?.reason;
    if (reason?.kind === 'error') {
      throw new Error(`模型调用失败：${reason.message || reason.kind}`);
    }
    if (reason?.kind === 'aborted') {
      throw Object.assign(new Error('模型调用已中止'), { name: 'AbortError' });
    }

    return text;
  }

  /** 兼容 `vendor/agent/eq-tuner.js` 需要的 `llm.stream(messages, {onChunk, signal})` 形状。 */
  function streamAdapter(agent) {
    return {
      async stream(messages, { onChunk = () => {}, signal } = {}) {
        const systemMessage = messages.find(message => message.role === 'system');
        const system = typeof systemMessage?.content === 'string' ? systemMessage.content : '';
        const user = messages
          .filter(message => message.role === 'user')
          .map(message => (typeof message.content === 'string'
            ? message.content
            : message.content.map(part => part.text || '').join('')))
          .join('\n');

        const result = await complete({ agent, system, user, signal, timeoutMs: 45000 });
        onChunk(result);
        return result;
      },
    };
  }

  return { complete, streamAdapter };
}
