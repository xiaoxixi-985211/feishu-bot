const express = require('express');
const { Client } = require('@larksuiteoapi/node-sdk');

const app = express();
app.use(express.json());

const APP_ID = process.env.APP_ID;
const APP_SECRET = process.env.APP_SECRET;

const client = new Client({
  appId: APP_ID,
  appSecret: APP_SECRET,
});

app.get('/', (req, res) => {
  res.send('Feishu Bot is running!');
});

app.post('/webhook/event', async (req, res) => {
  const body = req.body;

  // 飞书配置回调地址时，会发一个 url_verification 验证
  if (body.type === 'url_verification') {
    console.log('[verify] 收到 URL 验证请求');
    return res.json({ challenge: body.challenge });
  }

  // 处理消息事件
  const event = body.event;
  if (!event || event.type !== 'im.message.receive_v1') {
    return res.json({ code: 0 });
  }

  const msgType = event.message.message_type;
  const messageId = event.message.message_id;
  const chatType = event.message.chat_type; // p2p = 私聊, group = 群聊

  // 只回复私聊消息（避免在群里乱回）
  if (chatType !== 'p2p') {
    return res.json({ code: 0 });
  }

  try {
    let replyText = '';
    if (msgType === 'text') {
      const text = JSON.parse(event.message.content).text;
      replyText = `你说了: ${text}`;
    } else {
      replyText = `收到了一条 ${msgType} 类型的消息`;
    }

    await client.im.message.reply({
      path: { message_id: messageId },
      data: {
        content: JSON.stringify({ text: replyText }),
        msg_type: 'text',
      },
    });

    console.log(`[reply] 已回复: ${replyText}`);
  } catch (err) {
    console.error('[error] 回复失败:', err.message);
  }

  res.json({ code: 0 });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Feishu Bot server started on port ${PORT}`);
});
