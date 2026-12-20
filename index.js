
const express = require("express");
const app = express();

app.use(express.json());

const chats = new Map();

app.get("/", (req, res) => {
  res.send("💗 Reality Studio 16 está ONLINE!");
});

app.post("/chat", async (req, res) => {
  try {
    const { token, character, personality, message } = req.body;

    if (token !== process.env.CLIENT_TOKEN) {
      return res.status(401).json({ error: "Token inválido" });
    }

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Mensagem vazia" });
    }

    const name = String(character || "Participante").slice(0, 40);
    const style = String(personality || "Diva").slice(0, 300);
    const history = chats.get(name) || [];

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: "gpt-6.3-astra",
          instructions: `Você é ${name}, participante de um reality no Brookhaven.
Personalidade: ${style}.
Fale português brasileiro, seja natural, espontâneo e divertido.
Responda como participante de reality, com respostas curtas.`,
          input: [
            ...history,
            { role: "user", content: message }
          ]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error(data);
      return res.status(502).json({ error: "Erro na IA" });
    }

    const answer = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    if (!answer) {
      return res.status(502).json({ error: "Resposta vazia" });
    }

    chats.set(name, [
      ...history,
      { role: "user", content: message },
      { role: "assistant", content: answer }
    ].slice(-12));

    res.json({ answer });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erro no servidor" });
  }
});

app.listen(process.env.PORT || 3000, "0.0.0.0", () => {
  console.log("Reality Studio 16 iniciado!");
});
