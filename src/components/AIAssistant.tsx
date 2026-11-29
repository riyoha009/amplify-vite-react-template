/*
Written by Eromonsele Iyoha
in TypeScript
on 11/25/26
*/

// Import the necessary requirements for the AI Assistant
import { useState } from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "../../amplify/data/resource";
import type { WorkoutSession } from "../models/WorkoutSession";
import type { Meal } from "../models/Meal";

// Create a client to communicate with the Amplify backend
const client = generateClient<Schema>();

// Define the structure of a chat message
// role identifies who sent the message
// content stores the text of the message
type ChatMessage = {
    role: "user" | "assistant";
    content: string;
};

// Define the properties that the AI Assistant receives
type AIAssistantProps = {
    workouts: WorkoutSession[];
    meals: Meal[];
};

// Responsible for displaying the AI Assistant and
// handling communication between the user and the AI model
export default function AIAssistant({
    workouts,
    meals
}: AIAssistantProps) { 

    // Stores the message currently being entered by the user
    const [message, setMessage] = useState("");

    // Stores the conversation between the user and AI Assistant
    const [messages, setMessages] = useState<ChatMessage[]>([]);

    // Tracks whether the AI Assistant is generating a response
    const [isLoading, setIsLoading] = useState(false);

    // Stores an error message if a request fails
    const [error, setError] = useState("");

    // Sends the user's message to the AI Assistant
    async function handleSendMessage() {

        const userMessage = message.trim();

        // Prevent empty messages and simultaneous requests
        if (!userMessage || isLoading) {
            return;
        }

        // Add the user's message to the conversation
        setMessages(previous => [
            ...previous,
            {
                role: "user",
                content: userMessage
            }
        ]);

        // Clear the input field and previous errors
        setMessage("");
        setError("");
        setIsLoading(true);

        try {

            // Extract relevant information from recent workout sessions
	    // Retrieves up to 10 of the most recently added workouts
	    const workoutHistory = workouts.slice(0, 10).map(workout => ({
	        date: workout.date,
		workoutType: workout.workoutType,
		muscleGroup: workout.muscleGroup,
		totalSets: workout.getTotalSets(),
		totalVolume: workout.getTotalVolume(),
		exercises: workout.exercises.map(exercise => ({
		    name: exercise.name,
		    sets: exercise.sets.map(set => ({
			setNumber: set.setNumber,
			reps: set.reps,
			weight: set.weight
		    }))
		}))
	    }));

	    // Convert the workout history into a JSON string
	    const workoutHistoryJSON = JSON.stringify(workoutHistory);

	    // Extract relevant information from recent meals
	    const mealHistory = [...meals]
    		.sort((a, b) =>
        	new Date(b.date).getTime() -
        	new Date(a.date).getTime()
    		)
    	    .slice(0, 20)
    	    .map(meal => ({
                name: meal.name,
        	date: meal.date,
        	totalCalories: meal.getTotalCalories(),
        	totalProtein: meal.getTotalProtein(),
        	totalCarbohydrates: meal.getTotalCarbohydrates(),
        	totalFats: meal.getTotalFats(),
        	foods: meal.foods.map(food => ({
            	    name: food.name,
            	    servings: food.servings,
            	    calories: food.calories,
            	    protein: food.protein,
            	    carbohydrates: food.carbohydrates,
            	    fats: food.fats
        	}))
    	    }));

	// Convert the meal history into a JSON string
	const mealHistoryJSON = JSON.stringify(mealHistory);


	    // Invoke the custom Amplify query
	    // Send the user question, workout history, and meal history
	    const { data, errors } = 
		await client.queries.askAssistant({
		    message: userMessage,
		    workoutHistory: workoutHistoryJSON,
		    mealHistory: mealHistoryJSON
		}, {
		    authMode: "userPool"
		});

            // Check whether the request was successful
            if (errors?.length || !data) {
                throw new Error("Could not retrieve AI response.");
            }

            // Add the AI-generated response to the conversation
            setMessages(previous => [
                ...previous,
                {
                    role: "assistant",
                    content: data
                }
            ]);

        } catch (error) {

            console.error("AI Assistant error:", error);

            setError(
                "The AI Assistant is currently unavailable. Please try again."
            );

        } finally {

            // Indicates that the request has finished
            setIsLoading(false);
        }
    }

    // Return the JSX that defines the AI Assistant's UI
    return (
        <section className="panel">

            <h2>AI Fitness Assistant</h2>

            <p>
                Ask questions about workouts, nutrition,
                and fitness goals.
            </p>

	    <p>
	        Workouts recorded this session: {workouts.length}
	    </p>

	    <p>
	        Meals available: {meals.length}
	    </p>

	    <p>
	        Sending a message shares up to 10 of your recent
		workouts and 20 of your recent meals with OpenAI 
		for personalized analysis.Workout history is not 
		saved after refreshing or closing the application.
	    </p>

            {/* Display the conversation history */}
            <div>
                {messages.map((chatMessage, index) => (
                    <div key={index}>
                        <strong>
                            {chatMessage.role === "user"
                                ? "You"
                                : "FitTrack AI"}
                        </strong>

                        <p style={{ whiteSpace: "pre-wrap" }}>
                            {chatMessage.content}
                        </p>
                    </div>
                ))}
            </div>

            {/* Display a message while waiting for a response */}
            {isLoading && (
                <p>AI Assistant is thinking...</p>
            )}

            {/* Display an error if the request fails */}
            {error && (
                <p role="alert">{error}</p>
            )}

            {/* Form for entering and submitting a message */}
            <form onSubmit={event => {
                event.preventDefault();
                void handleSendMessage();
            }}>

                <input
                    type="text"
                    aria-label="Message to AI Assistant"
                    placeholder="Ask a fitness question..."
                    value={message}
                    maxLength={2000}
                    onChange={event =>
                        setMessage(event.target.value)
                    }
                    disabled={isLoading}
                />

                <button
                    type="submit"
                    className="primary-button"
                    disabled={isLoading || !message.trim()}
                >
                    Send
                </button>

            </form>

        </section>
    );
}
