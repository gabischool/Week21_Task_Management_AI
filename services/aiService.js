import OpenAI from "openai";

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

/**
 * Extract and parse task data from AI response
 * @param {string} responseContent - Raw response from OpenAI
 * @returns {Object} Parsed task data with validation
 */
export function extractTaskFromAIResponse(responseContent) {
  try {
    if (!responseContent) {
      throw new Error("No response content provided");
    }

    // Extract JSON from the response (in case there's extra text)
    const jsonMatch = responseContent.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Invalid JSON response from AI");
    }

    // Parse the JSON response
    const taskData = JSON.parse(jsonMatch[0]);

    // Validate the required fields
    if (!taskData.title || !taskData.description) {
      throw new Error(
        "AI response missing required fields (title or description)"
      );
    }

    // Set default values if not provided
    const validatedTaskData = {
      title: taskData.title,
      description: taskData.description,
      priority: taskData.priority || "medium",
      status: taskData.status || "pending",
      subtasks: taskData.subtasks || [],
    };

    // Validate subtasks if they exist
    if (validatedTaskData.subtasks.length > 0) {
      validatedTaskData.subtasks = validatedTaskData.subtasks.map(
        (subtask, index) => {
          if (!subtask.title) {
            throw new Error(`Subtask ${index + 1} missing title`);
          }
          return {
            title: subtask.title,
            description: subtask.description || "",
            completed: subtask.completed || false,
          };
        }
      );
    }

    return validatedTaskData;
  } catch (error) {
    throw new Error(
      `Failed to extract task from AI response: ${error.message}`
    );
  }
}

/**
 * Generate task using OpenAI API
 * @param {string} prompt - User's task description
 * @returns {Object} Parsed and validated task data
 */
export async function generateTaskWithAI(prompt) {
  try {
    // 1. Check if API key is configured
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key is not configured in environment variables");
    }

    if (!prompt || prompt.trim().length === 0) {
      throw new Error("Prompt is required to generate a task");
    }

    // 2. Create system prompt
    const systemPrompt = `
You are a helpful task management assistant.
Your job is to create a single main task with a clear title, description, priority, status, 
and an array of subtasks based on the user's description.

Respond ONLY in valid JSON with the following structure:
{
  "title": "string",
  "description": "string",
  "priority": "low" | "medium" | "high",
  "status": "pending" | "in-progress" | "completed",
  "subtasks": [
    { "title": "string", "description": "string", "completed": false }
  ]
}

Guidelines:
- Make the title concise but descriptive.
- Description should explain the task clearly.
- Include 2-5 relevant subtasks if possible.
- Ensure JSON is properly formatted with no extra commentary.
`;

    // 3. User prompt
    const userPrompt = `Create a task based on this description: ${prompt}`;

    // 4. Call OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    // 5. Extract response content
    const responseContent = completion.choices[0]?.message?.content;
    if (!responseContent) {
      throw new Error("No response from AI");
    }

    // 6. Parse & validate
    const taskData = extractTaskFromAIResponse(responseContent);

    // 7. Return parsed task
    return taskData;

  } catch (error) {
    console.error("Error generating task with AI:", error);
    throw new Error(`Failed to generate task: ${error.message}`);
  }
}