const functions = require("firebase-functions");

exports.calculateTCO = functions.https.onRequest((request, response) => {
    // Enable CORS
    response.set("Access-Control-Allow-Origin", "*");

    if (request.method === "OPTIONS") {
        // Send response to OPTIONS requests
        response.set("Access-Control-Allow-Methods", "GET, POST");
        response.set("Access-Control-Allow-Headers", "Content-Type");
        response.set("Max-Age", "3600");
        response.status(204).send("");
        return;
    }

    if (request.method !== "POST") {
        response.status(405).send("Method Not Allowed");
        return;
    }

    try {
        const data = request.body;

        // Basic Validation (Backend side)
        if (!data.deviceCount || data.deviceCount < 200) {
            response.status(400).send({ error: "Minimum device count is 200." });
            return;
        }

        const years = 10;
        const results = [];

        let currentSaaSPricePerDevice = 150;
        let currentHardware = parseFloat(data.hardwareSpend) || 0;
        let currentSoftware = parseFloat(data.softwareSpend) || 0;
        let currentStorage = parseFloat(data.storageSpend) || 0;
        let currentFTEAllocated = (parseFloat(data.fteSpend) || 0) * 0.25;

        let cumulativeSaaS = 0;
        let cumulativeOnPrem = 0;

        for (let i = 1; i <= years; i++) {
            // SaaS Calculation
            const saasCost = currentSaaSPricePerDevice * data.deviceCount;
            cumulativeSaaS += saasCost;

            // On-Prem Calculation
            const onPremCost = currentHardware + currentSoftware + currentStorage + currentFTEAllocated;
            cumulativeOnPrem += onPremCost;

            results.push({
                year: i,
                saas: cumulativeSaaS,
                onPrem: cumulativeOnPrem,
                saasAnnual: saasCost,
                onPremAnnual: onPremCost
            });

            // Apply Growth Rates for Next Year
            currentSaaSPricePerDevice *= 1.05; // 5% increase

            currentHardware *= 1.15; // 15% increase
            currentSoftware *= 1.15;
            currentStorage *= 1.15;
            currentFTEAllocated *= 1.10; // 10% increase
        }

        response.status(200).json(results);

    } catch (error) {
        console.error("Error calculating TCO:", error);
        response.status(500).send({ error: "Internal Server Error" });
    }
});
