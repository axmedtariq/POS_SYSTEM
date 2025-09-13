const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const errorMsg = document.getElementById('error-msg');
const registerButton = document.getElementById('registerButton');

// Ensure all elements exist before adding listeners to prevent errors
if (loginForm && emailInput && passwordInput && errorMsg && registerButton) {
    // Handle Form Submission (for both login and register)
    loginForm.addEventListener('submit', (event) => {
        // Prevent the form from reloading the page
        event.preventDefault();

        const email = emailInput.value;
        const password = passwordInput.value;

        // Use the 'auth' object from your firebase-config.js file
        auth.signInWithEmailAndPassword(email, password)
            .then(() => {
                // Login successful, redirect to the main page
                window.location.href = 'index.html';
            })
            .catch(err => {
                // Login failed, display error message
                errorMsg.textContent = `Login failed: ${err.message}`;
            });
    });

    // Handle Register Button Click
    registerButton.addEventListener('click', (event) => {
        // Prevent the button from reloading the page
        event.preventDefault();

        const email = emailInput.value;
        const password = passwordInput.value;

        // Check if both fields are filled
        if (email.length === 0 || password.length === 0) {
            errorMsg.textContent = "Please enter both email and password to register.";
            return;
        }

        // Use the 'auth' object from your firebase-config.js file
        auth.createUserWithEmailAndPassword(email, password)
            .then((userCredential) => {
                // Registration successful
                errorMsg.textContent = "Registration successful! Redirecting...";
                errorMsg.style.color = "#28a745";

                // Log the new user and redirect to the main page
                console.log("User registered:", userCredential.user);
                window.location.href = 'index.html';
            })
            .catch((error) => {
                // Registration failed, display the error message
                errorMsg.textContent = `Registration failed: ${error.message}`;
                errorMsg.style.color = "#d9534f";
                console.error("Registration Error:", error);
            });
    });
} else {
    // This message helps in debugging if elements are not found
    console.error("Error: One or more required HTML elements were not found. Please check your HTML IDs.");
}
