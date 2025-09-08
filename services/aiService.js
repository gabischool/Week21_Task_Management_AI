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
    // 1. Check if the OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OpenAI API key not configured in environment variables");
    }

    // 2. Create a system prompt that tells the AI what to do
    const systemPrompt = `You are a task management assistant that helps users break down their goals into actionable tasks and subtasks.

Your job is to:
- Create a clear, actionable main task based on the user's description
- Break it down into 3-5 specific subtasks that help complete the main task
- Assign appropriate priority and status
- Provide helpful descriptions

Guidelines:
- Make tasks specific and actionable
- Each subtask should be a concrete step toward completing the main task
- Use clear, professional language
- Set realistic priorities (low, medium, high, urgent)
- Default status should be "pending"

IMPORTANT: Respond ONLY with valid JSON in exactly this format:
{
  "title": "Main task title",
  "description": "Detailed description of what needs to be accomplished",
  "priority": "medium",
  "status": "pending",
  "subtasks": [
    {
      "title": "Subtask 1 title",
      "description": "Description of what this subtask involves",
      "completed": false
    },
    {
      "title": "Subtask 2 title", 
      "description": "Description of what this subtask involves",
      "completed": false
    }
  ]
}`;

    // 3. Create a user prompt that includes the user's task description
    const userPrompt = `Please create a task with subtasks for: ${prompt}`;

    // 4. Call the OpenAI API
    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    // 5. Extract the response content from the API call
    const responseContent = completion.choices[0]?.message?.content;
    
    if (!responseContent) {
      throw new Error("No response received from OpenAI API");
    }

    // 6. Use the extractTaskFromAIResponse function to parse and validate the response
    const parsedTaskData = extractTaskFromAIResponse(responseContent);

    // 7. Return the parsed task data
    return parsedTaskData;

  } catch (error) {
    // 8. Handle errors appropriately
    if (error.message.includes("OpenAI API key not configured")) {
      throw error; // Re-throw configuration errors as-is
    }
    
    if (error.code === 'insufficient_quota') {
      throw new Error("OpenAI API quota exceeded. Please check your billing settings.");
    }
    
    if (error.code === 'invalid_api_key') {
      throw new Error("Invalid OpenAI API key. Please check your configuration.");
    }
    
    if (error.message.includes("Failed to extract task from AI response")) {
      throw new Error(`Failed to parse AI response: ${error.message}`);
    }

    // For any other errors, provide a meaningful message
    throw new Error(`AI task generation failed: ${error.message}`);
  }
}
