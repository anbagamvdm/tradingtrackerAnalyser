import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY || "";
    if (!apiKey) {
      console.error("GEMINI_API_KEY is missing in environment variables");
      return NextResponse.json({ error: "Configuration error: GEMINI_API_KEY not found" }, { status: 500 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    // Use gemini-2.0-flash which is available for this API key
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const data = await req.json();
    const { 
      winRate, 
      riskReward, 
      netProfit, 
      avgWin, 
      avgLoss, 
      totalDays, 
      capitalUtilization, 
      riskPerTrade,
      tradesCount
    } = data;

  const prompt = `Analyze trading performance. Return JSON only:

Win Rate: ${winRate.toFixed(1)}% | R:R: ${riskReward} | Net: ₹${netProfit.toFixed(2)}
Avg Win: ₹${avgWin.toFixed(2)} | Avg Loss: ₹${Math.abs(avgLoss).toFixed(2)}
Risk/Trade: ${riskPerTrade.toFixed(1)}% | Trades: ${tradesCount}

JSON format:
{
  "title": "2-3 words max",
  "feedback": "One short sentence (under 10 words)",
  "advice": ["5-10 word lesson", "5-10 word lesson"]
}

Rules: Be direct. No fluff. Actionable only.`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    // Extract JSON from the response (sometimes AI adds markdown formatting)
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const resultJson = jsonMatch ? JSON.parse(jsonMatch[0]) : {
        title: "Trading Analyst",
        feedback: "Analysis completed. Continue monitoring your metrics.",
        advice: ["Maintain discipline.", "Follow your plan.", "Review entries."]
    };

    return NextResponse.json(resultJson);
  } catch (error: any) {
    console.error("AI Analysis Error Details:", {
        message: error.message,
        stack: error.stack,
        status: error.status,
        statusText: error.statusText,
        details: error.errorDetails
    });
    return NextResponse.json(
      { error: "Failed to analyze trading data", details: error.message },
      { status: 500 }
    );
  }
}
