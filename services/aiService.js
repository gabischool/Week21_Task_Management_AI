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
    // 1. Check if the OpenAI API key is configured in environment variables
    if (!process.env.OPENAI_API_KEY) {
      throw new Error(
        "OpenAI API key is not configured. Please set OPENAI_API_KEY in your .env file"
      );
    }

    // 2. Create a system prompt that tells the AI what to do
    const systemPrompt = `You are a helpful task management assistant. Your job is to create well-structured tasks with subtasks based on user descriptions.

When given a task description, you should:
- Create a clear and concise task title
- Write a detailed description of the task
- Break down the task into logical subtasks (3-5 subtasks is ideal)
- Assign a priority level (low, medium, or high)
- Set the status as "pending"

Respond ONLY with a valid JSON object in this exact format:
{
  "title": "Task title here",
  "description": "Detailed description of the task",
  "priority": "medium",
  "status": "pending",
  "subtasks": [
    {
      "title": "Subtask 1 title",
      "description": "Subtask 1 description",
      "completed": false
    },
    {
      "title": "Subtask 2 title",
      "description": "Subtask 2 description",
      "completed": false
    }
  ]
}

Make sure the subtasks are actionable, specific, and help break down the main task into manageable steps.`;

    // 3. Create a user prompt that includes the user's task description
    const userPrompt = `Create a task based on this description: ${prompt}`;

    // 4. Call the OpenAI API using the openai client
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    // 5. Extract the response content from the API call
    const responseContent = completion.choices[0]?.message?.content;

    if (!responseContent) {
      throw new Error("No response content received from OpenAI API");
    }

    // 6. Use the extractTaskFromAIResponse function to parse and validate the response
    const taskData = extractTaskFromAIResponse(responseContent);

    // 7. Return the parsed task data
    return taskData;
  } catch (error) {
    // 8. Handle errors appropriately
    if (error.message.includes("OpenAI API") || error.message.includes("AI response")) {
      throw error;
    }
    throw new Error(
      `Failed to generate task with AI: ${error.message}`
    );
  }
}
