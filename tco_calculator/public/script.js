document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('tco-form');
    const deviceCountInput = document.getElementById('deviceCount');
    const fteSpendInput = document.getElementById('fteSpend');
    const fteFeedback = document.getElementById('fteFeedback');
    const deviceCountError = document.getElementById('deviceCountError');
    const fteSpendError = document.getElementById('fteSpendError');
    const summaryResults = document.getElementById('summaryResults');
    const savingsAmount = document.getElementById('savingsAmount');
    const contactMessage = document.getElementById('contactMessage');
    
    let chartInstance = null;

    // FTE Dynamic Feedback
    fteSpendInput.addEventListener('input', () => {
        const val = parseFloat(fteSpendInput.value);
        if (!isNaN(val)) {
            const allocated = val * 0.25;
            fteFeedback.textContent = `Allocated Cost (25%): $${allocated.toLocaleString()}`;
        } else {
            fteFeedback.textContent = '';
        }
    });

    // Form Submission
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Validation
        let isValid = true;
        const deviceCount = parseInt(deviceCountInput.value);
        const fteSpend = parseFloat(fteSpendInput.value);

        if (deviceCount < 200) {
            deviceCountInput.classList.add('input-error');
            deviceCountError.style.display = 'block';
            isValid = false;
        } else {
            deviceCountInput.classList.remove('input-error');
            deviceCountError.style.display = 'none';
        }

        if (fteSpend < 100000) {
            fteSpendInput.classList.add('input-error');
            fteSpendError.style.display = 'block';
            isValid = false;
        } else {
            fteSpendInput.classList.remove('input-error');
            fteSpendError.style.display = 'none';
        }

        if (!isValid) return;

        // Gather Data
        const formData = {
            deviceCount: deviceCount,
            hardwareSpend: parseFloat(document.getElementById('hardwareSpend').value) || 0,
            softwareSpend: parseFloat(document.getElementById('softwareSpend').value) || 0,
            storageSpend: parseFloat(document.getElementById('storageSpend').value) || 0,
            fteSpend: fteSpend
        };

        // Call Calculation Logic
        // NOTE: In a real deployment, this would fetch the Cloud Function.
        // For this implementation, we will include the logic locally to ensure it works 
        // without needing a full backend deployment for the user to test immediately.
        // If the user deploys, we can switch this to a fetch call.
        
        try {
            const result = calculateTCOLocally(formData);
            renderChart(result);
            displaySummary(result);
            summaryResults.classList.remove('hidden');
        } catch (error) {
            console.error("Calculation error:", error);
            alert("An error occurred while calculating.");
        }
    });

    function calculateTCOLocally(data) {
        const years = 10;
        const results = [];
        
        let currentSaaSPricePerDevice = 150;
        let currentHardware = data.hardwareSpend;
        let currentSoftware = data.softwareSpend;
        let currentStorage = data.storageSpend;
        let currentFTEAllocated = data.fteSpend * 0.25;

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

        return results;
    }

    function renderChart(data) {
        const ctx = document.getElementById('tcoChart').getContext('2d');
        
        if (chartInstance) {
            chartInstance.destroy();
        }

        const labels = data.map(d => `Year ${d.year}`);
        const saasData = data.map(d => d.saas);
        const onPremData = data.map(d => d.onPrem);

        chartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'SaaS Cumulative Cost',
                        data: saasData,
                        borderColor: '#2563eb', // Primary Blue
                        backgroundColor: 'rgba(37, 99, 235, 0.1)',
                        tension: 0.3,
                        fill: false
                    },
                    {
                        label: 'On-Prem Cumulative Cost',
                        data: onPremData,
                        borderColor: '#ef4444', // Red/Orange for contrast
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        tension: 0.3,
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed.y !== null) {
                                    label += new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(context.parsed.y);
                                }
                                return label;
                            },
                            afterBody: function(tooltipItems) {
                                const saasVal = tooltipItems[0].raw;
                                const onPremVal = tooltipItems[1].raw;
                                const savings = onPremVal - saasVal;
                                return `Net Savings: ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(savings)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: function(value) {
                                return '$' + value.toLocaleString();
                            }
                        }
                    }
                }
            }
        });
    }

    function displaySummary(data) {
        const finalYear = data[data.length - 1];
        const totalSavings = finalYear.onPrem - finalYear.saas;

        if (totalSavings >= 0) {
            savingsAmount.textContent = `Total 10-Year Savings: ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalSavings)}`;
            savingsAmount.classList.remove('negative');
            contactMessage.classList.add('hidden');
        } else {
            savingsAmount.textContent = `Total 10-Year Cost Difference: ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalSavings)}`;
            savingsAmount.classList.add('negative');
            contactMessage.classList.remove('hidden');
        }
    }
});
