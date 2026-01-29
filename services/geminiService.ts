
import { GoogleGenAI, Type } from "@google/genai";
import { ClientData } from "../types";

export const generateEconomicReport = async (data: ClientData[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  const prompt = `Analise os dados financeiros reais da cidade BRz Roleplay. Aqui está a lista dos mais ricos (Top 20):
  ${JSON.stringify(data.map(c => ({ player: c.user_name, fortune: c.rus })))}
  
  Crie um comentário breve e luxuoso (estilo Forbes ou colunista de elite) sobre a economia da cidade. 
  Fale sobre o poder de compra e quem está dominando as ruas com seus 'Rus'.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "Resumo sofisticado da economia." },
            topTrend: { type: Type.STRING, description: "Tendência observada nos saldos Rus." },
            inequalityScore: { type: Type.STRING, description: "Status de concentração de riqueza." }
          },
          required: ["summary", "topTrend", "inequalityScore"]
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Gemini Error:", error);
    return {
      summary: "A elite de BRz RP continua expandindo seus domínios através de acúmulos massivos de Rus.",
      topTrend: "Dominação financeira por poucos players.",
      inequalityScore: "Status VIP Diamante"
    };
  }
};
