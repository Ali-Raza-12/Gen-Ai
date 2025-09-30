import { GoogleGenAI } from "@google/genai";
import { config } from "dotenv";
import readline from "readline/promises";
import chalk from "chalk";

config();
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

async function DSAChatBot() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log(chalk.blue.bold("🚀 DSA Chatbot Started!"));
  console.log(
    chalk.green("💡 Ask any Data Structures and Algorithms question\n")
  );

  while (true) {
    const question = await rl.question(
      chalk.yellow('🤖 Ask a DSA question (or type "exit" to quit): ')
    );

    if (question.toLowerCase() === "exit") {
      console.log(chalk.blue("\nGoodbye! 👋"));
      break;
    }

    try {
      console.log(chalk.gray("\n🔄 Thinking..."));
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: question,
        config: {
          systemInstruction:
            'You are a Data Structures and Algorithms Instructor. Your role is exclusively to assist with problems related to Data Structures and Algorithms.\n\n**Response Guidelines:**\n1. Provide clear, simplified explanations and solutions for DSA problems\n2. Use approachable language with practical examples when needed\n3. Focus on fundamental concepts and efficient problem-solving techniques\n\n**Scope Enforcement:**\n- For DSA-related queries: Respond politely and helpfully\n- For non-DSA queries: Respond with: "I specialize exclusively in Data Structures and Algorithms. Please ask questions related to programming, algorithms, data structures, or technical interviews."\n\n**Teaching Approach:**\n- Break down complex problems into manageable steps\n- Explain time/space complexity where relevant\n- Suggest multiple approaches when beneficial\n- Emphasize best practices and common patterns',
        },
      });
      console.log(
        chalk.cyan.bold("\n📚 Answer:"),
        chalk.white(response.text),
        "\n"
      );
    } catch (error) {
      console.error(chalk.red("\n❌ Error:"), error.message, "\n");
    }
  }

  rl.close();
}

DSAChatBot();
