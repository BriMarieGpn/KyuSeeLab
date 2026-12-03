const statusElement = document.getElementById("status");
const checkButton = document.getElementById("check-button");

async function checkConnection() {
    checkButton.disabled = true;
    statusElement.textContent = "Checking connection...";

    try {
        const response = await fetch("/api/health", {
            cache: "no-store"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.message || "Connection check failed."
            );
        }

        statusElement.textContent = result.message;
    } catch (error) {
        statusElement.textContent =
            "Check failed. Confirm Java and MySQL are running.";

        console.error(error);
    } finally {
        checkButton.disabled = false;
    }
}

checkButton.addEventListener("click", checkConnection);

checkConnection();