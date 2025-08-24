/**
 * Main JavaScript for RISC-V Virtual Memory Simulator
 * Handles UI interactions and coordinates between frontend and backend
 */

class VirtualMemorySimulator {
    constructor() {
        this.currentResults = null;
        this.animationController = null;
        this.simulatorController = null;
        
        this.initializeEventListeners();
        this.initializeTabs();
        this.setupInputTypeToggle();
    }
    
    initializeEventListeners() {
        // Run simulation button
        document.getElementById('run-simulation').addEventListener('click', () => {
            this.runSimulation();
        });
        
        // Reset simulator button
        document.getElementById('reset-simulator').addEventListener('click', () => {
            this.resetSimulator();
        });
        
        // Step through button
        document.getElementById('step-through').addEventListener('click', () => {
            this.stepThroughSimulation();
        });
        
        // Load sample trace button
        document.getElementById('load-sample').addEventListener('click', () => {
            this.loadSampleTrace();
        });
        
        // Animation controls
        document.getElementById('play-animation').addEventListener('click', () => {
            if (this.animationController) {
                this.animationController.play();
            }
        });
        
        document.getElementById('pause-animation').addEventListener('click', () => {
            if (this.animationController) {
                this.animationController.pause();
            }
        });
        
        document.getElementById('reset-animation').addEventListener('click', () => {
            if (this.animationController) {
                this.animationController.reset();
            }
        });
    }
    
    initializeTabs() {
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabPanes = document.querySelectorAll('.tab-pane');
        
        tabButtons.forEach(button => {
            button.addEventListener('click', () => {
                const targetTab = button.getAttribute('data-tab');
                
                // Remove active class from all buttons and panes
                tabButtons.forEach(btn => btn.classList.remove('active'));
                tabPanes.forEach(pane => pane.classList.remove('active'));
                
                // Add active class to clicked button and corresponding pane
                button.classList.add('active');
                document.getElementById(`${targetTab}-tab`).classList.add('active');
            });
        });
    }
    
    setupInputTypeToggle() {
        const inputTypeSelect = document.getElementById('input-type');
        const addressInput = document.getElementById('address-input');
        const traceInput = document.getElementById('trace-input');
        
        inputTypeSelect.addEventListener('change', () => {
            if (inputTypeSelect.value === 'address') {
                addressInput.classList.remove('hidden');
                traceInput.classList.add('hidden');
            } else {
                addressInput.classList.add('hidden');
                traceInput.classList.remove('hidden');
            }
        });
    }
    
    async runSimulation() {
        const inputType = document.getElementById('input-type').value;
        
        try {
            this.showLoading();
            
            if (inputType === 'address') {
                await this.simulateSingleAddress();
            } else {
                await this.simulateInstructionTrace();
            }
            
        } catch (error) {
            console.error('Simulation error:', error);
            this.showError('Simulation failed: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }
    
    async simulateSingleAddress() {
        const virtualAddress = document.getElementById('virtual-address').value;
        const config = this.getSimulationConfig();
        
        const response = await fetch('/api/simulate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                virtual_address: virtualAddress,
                ...config
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            this.currentResults = data.result;
            this.updateUI(data.result);
            this.initializeAnimation(data.result);
        } else {
            throw new Error(data.error || 'Unknown error occurred');
        }
    }
    
    async simulateInstructionTrace() {
        const instructionTrace = document.getElementById('instruction-trace').value;
        const config = this.getSimulationConfig();
        
        // Parse instruction trace
        const instructions = instructionTrace
            .split('\n')
            .map(line => line.trim())
            .filter(line => line.length > 0);
        
        const response = await fetch('/api/simulate_trace', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                instructions: instructions,
                ...config
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.success) {
            this.currentResults = data;
            this.updateUI(data);
            this.initializeAnimation(data);
        } else {
            throw new Error(data.error || 'Unknown error occurred');
        }
    }
    
    getSimulationConfig() {
        return {
            tlb_size: parseInt(document.getElementById('tlb-size').value),
            replacement_policy: document.getElementById('replacement-policy').value,
            enable_tlb: document.getElementById('enable-tlb').checked,
            enable_page_faults: document.getElementById('enable-page-faults').checked
        };
    }
    
    updateUI(results) {
        this.updatePerformanceMetrics(results);
        this.updateDetailedResults(results);
    }
    
    updatePerformanceMetrics(results) {
        let metrics;
        
        if (results.overall_statistics) {
            // Instruction trace results
            metrics = results.overall_statistics;
        } else if (results.performance_metrics) {
            // Single address results
            metrics = results.performance_metrics;
        } else {
            return;
        }
        
        // Update metric cards
        document.getElementById('tlb-hit-rate').textContent = 
            (metrics.tlb_hit_rate * 100).toFixed(1) + '%';
        
        document.getElementById('page-fault-rate').textContent = 
            (metrics.page_fault_rate * 100).toFixed(1) + '%';
        
        document.getElementById('total-accesses').textContent = 
            metrics.total_accesses || metrics.total_translations || 0;
        
        document.getElementById('successful-translations').textContent = 
            metrics.successful_translations || metrics.total_translations || 0;
    }
    
    updateDetailedResults(results) {
        this.updateTranslationDetails(results);
        this.updateTLBDetails(results);
        this.updatePageTableDetails(results);
        this.updateTraceDetails(results);
    }
    
    updateTranslationDetails(results) {
        const container = document.getElementById('translation-details');
        
        if (results.overall_statistics) {
            // Instruction trace results
            container.innerHTML = this.formatTraceResults(results);
        } else {
            // Single address results
            container.innerHTML = this.formatSingleAddressResults(results);
        }
    }
    
    formatSingleAddressResults(result) {
        let html = '<div class="result-section">';
        html += `<h4>Address Translation Result</h4>`;
        html += `<p><strong>Virtual Address:</strong> 0x${result.virtual_address.toString(16).toUpperCase()}</p>`;
        html += `<p><strong>Virtual Page:</strong> 0x${result.virtual_page.toString(16).toUpperCase()}</p>`;
        
        if (result.translation_successful) {
            html += `<p><strong>Physical Address:</strong> 0x${result.physical_address.toString(16).toUpperCase()}</p>`;
            html += `<p><strong>Translation:</strong> <span class="success">Successful</span></p>`;
        } else {
            html += `<p><strong>Translation:</strong> <span class="error">Failed</span></p>`;
        }
        
        html += `<p><strong>TLB Hit:</strong> ${result.tlb_hit ? '<span class="success">Yes</span>' : '<span class="warning">No</span>'}</p>`;
        html += `<p><strong>Page Fault:</strong> ${result.page_fault ? '<span class="error">Yes</span>' : '<span class="success">No</span>'}</p>`;
        
        if (result.page_table_walk && result.page_table_walk.length > 0) {
            html += '<h5>Page Table Walk:</h5>';
            html += '<div class="walk-trace">';
            result.page_table_walk.forEach((step, index) => {
                html += `<div class="walk-step">${index + 1}. ${step.step}: ${JSON.stringify(step)}</div>`;
            });
            html += '</div>';
        }
        
        html += '</div>';
        return html;
    }
    
    formatTraceResults(results) {
        let html = '<div class="result-section">';
        html += `<h4>Instruction Trace Results</h4>`;
        html += `<p><strong>Total Instructions:</strong> ${results.overall_statistics.total_instructions}</p>`;
        html += `<p><strong>Total Addresses:</strong> ${results.overall_statistics.total_addresses}</p>`;
        html += `<p><strong>Total Translations:</strong> ${results.overall_statistics.total_translations}</p>`;
        
        html += '<h5>Instruction Details:</h5>';
        results.instructions.forEach((instruction, index) => {
            html += `<div class="instruction-result">`;
            html += `<strong>${index + 1}. ${instruction.instruction}</strong>`;
            html += `<p>Addresses: ${instruction.addresses.map(addr => '0x' + addr.toString(16).toUpperCase()).join(', ')}</p>`;
            
            instruction.translations.forEach((translation, tIndex) => {
                html += `<div class="translation-result">`;
                html += `  Translation ${tIndex + 1}: ${translation.tlb_hit ? 'TLB Hit' : 'TLB Miss'} | `;
                html += `${translation.page_fault ? 'Page Fault' : 'No Page Fault'}`;
                html += `</div>`;
            });
            html += `</div>`;
        });
        
        html += '</div>';
        return html;
    }
    
    updateTLBDetails(results) {
        const container = document.getElementById('tlb-details');
        
        if (results.tlb_state) {
            const tlb = results.tlb_state;
            let html = '<div class="tlb-info">';
            html += `<h4>TLB Configuration</h4>`;
            html += `<p><strong>Size:</strong> ${tlb.size} entries</p>`;
            html += `<p><strong>Replacement Policy:</strong> ${tlb.replacement_policy}</p>`;
            html += `<p><strong>Current Entries:</strong> ${tlb.statistics.current_entries}</p>`;
            
            html += `<h4>TLB Statistics</h4>`;
            html += `<p><strong>Hits:</strong> ${tlb.statistics.hits}</p>`;
            html += `<p><strong>Misses:</strong> ${tlb.statistics.misses}</p>`;
            html += `<p><strong>Evictions:</strong> ${tlb.statistics.evictions}</p>`;
            html += `<p><strong>Hit Rate:</strong> ${(tlb.statistics.hit_rate * 100).toFixed(1)}%</p>`;
            
            if (tlb.entries && tlb.entries.length > 0) {
                html += `<h4>TLB Entries</h4>`;
                html += '<div class="tlb-entries">';
                tlb.entries.forEach((entry, index) => {
                    html += `<div class="tlb-entry">`;
                    html += `  <strong>Entry ${index + 1}:</strong> VPN 0x${entry.virtual_page.toString(16).toUpperCase()} → PPN 0x${entry.physical_page.toString(16).toUpperCase()}`;
                    html += `  <br><small>Access Count: ${entry.access_count}</small>`;
                    html += `</div>`;
                });
                html += '</div>';
            }
            
            html += '</div>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p class="placeholder-text">No TLB data available</p>';
        }
    }
    
    updatePageTableDetails(results) {
        const container = document.getElementById('page-table-details');
        
        if (results.page_table_state) {
            const pt = results.page_table_state;
            let html = '<div class="page-table-info">';
            html += `<h4>Page Table Statistics</h4>`;
            html += `<p><strong>Page Faults:</strong> ${pt.statistics.page_faults}</p>`;
            html += `<p><strong>Page Allocations:</strong> ${pt.statistics.page_allocations}</p>`;
            html += `<p><strong>Page Directory Entries:</strong> ${pt.page_directory_entries}</p>`;
            html += `<p><strong>Page Table Entries:</strong> ${pt.page_table_entries}</p>`;
            html += '</div>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p class="placeholder-text">No page table data available</p>';
        }
    }
    
    updateTraceDetails(results) {
        const container = document.getElementById('trace-details');
        
        if (results.overall_statistics) {
            let html = '<div class="trace-info">';
            html += `<h4>Trace Summary</h4>`;
            html += `<p><strong>Total Instructions:</strong> ${results.overall_statistics.total_instructions}</p>`;
            html += `<p><strong>Total Addresses:</strong> ${results.overall_statistics.total_addresses}</p>`;
            html += `<p><strong>TLB Hits:</strong> ${results.overall_statistics.tlb_hits}</p>`;
            html += `<p><strong>TLB Misses:</strong> ${results.overall_statistics.tlb_misses}</p>`;
            html += `<p><strong>Page Faults:</strong> ${results.overall_statistics.page_faults}</p>`;
            html += '</div>';
            container.innerHTML = html;
        } else {
            container.innerHTML = '<p class="placeholder-text">No trace data available</p>';
        }
    }
    
    initializeAnimation(results) {
        if (this.animationController) {
            this.animationController.destroy();
        }
        
        this.animationController = new MemoryAnimationController(
            document.getElementById('animation-canvas'),
            results
        );
    }
    
    async resetSimulator() {
        try {
            this.showLoading();
            
            const response = await fetch('/api/reset', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                }
            });
            
            if (response.ok) {
                this.currentResults = null;
                this.resetUI();
                
                if (this.animationController) {
                    this.animationController.destroy();
                    this.animationController = null;
                }
                
                this.showSuccess('Simulator reset successfully');
            } else {
                throw new Error('Failed to reset simulator');
            }
        } catch (error) {
            console.error('Reset error:', error);
            this.showError('Reset failed: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }
    
    resetUI() {
        // Reset performance metrics
        document.getElementById('tlb-hit-rate').textContent = '0%';
        document.getElementById('page-fault-rate').textContent = '0%';
        document.getElementById('total-accesses').textContent = '0';
        document.getElementById('successful-translations').textContent = '0';
        
        // Reset detailed results
        const containers = [
            'translation-details',
            'tlb-details', 
            'page-table-details',
            'trace-details'
        ];
        
        containers.forEach(id => {
            const container = document.getElementById(id);
            container.innerHTML = '<p class="placeholder-text">Run a simulation to see results...</p>';
        });
    }
    
    stepThroughSimulation() {
        if (this.animationController) {
            this.animationController.step();
        } else {
            this.showWarning('No simulation results available. Run a simulation first.');
        }
    }
    
    loadSampleTrace() {
        const sampleTrace = `lw t0, 0(sp)
sw t1, 4(sp)
lw t2, 8(sp)
sw t3, 12(sp)
lw t4, 16(sp)
sw t5, 20(sp)
lw t6, 24(sp)
sw s0, 28(sp)`;
        
        document.getElementById('instruction-trace').value = sampleTrace;
    }
    
    showLoading() {
        document.getElementById('loading-overlay').classList.remove('hidden');
    }
    
    hideLoading() {
        document.getElementById('loading-overlay').classList.add('hidden');
    }
    
    showSuccess(message) {
        this.showNotification(message, 'success');
    }
    
    showError(message) {
        this.showNotification(message, 'error');
    }
    
    showWarning(message) {
        this.showNotification(message, 'warning');
    }
    
    showNotification(message, type) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'exclamation-triangle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Remove after 5 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 5000);
    }
}

// Initialize the simulator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.simulator = new VirtualMemorySimulator();
});

// Add notification styles
const style = document.createElement('style');
style.textContent = `
    .notification {
        position: fixed;
        top: 20px;
        right: 20px;
        background: white;
        border-radius: 10px;
        padding: 15px 20px;
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
        transform: translateX(400px);
        transition: transform 0.3s ease;
        z-index: 1001;
        border-left: 4px solid #667eea;
    }
    
    .notification.show {
        transform: translateX(0);
    }
    
    .notification-success {
        border-left-color: #48bb78;
    }
    
    .notification-error {
        border-left-color: #f56565;
    }
    
    .notification-warning {
        border-left-color: #ed8936;
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-content i {
        font-size: 1.2rem;
    }
    
    .notification-success .notification-content i {
        color: #48bb78;
    }
    
    .notification-error .notification-content i {
        color: #f56565;
    }
    
    .notification-warning .notification-content i {
        color: #ed8936;
    }
    
    .result-section {
        margin-bottom: 20px;
    }
    
    .result-section h4 {
        color: #2d3748;
        margin-bottom: 15px;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 8px;
    }
    
    .result-section h5 {
        color: #4a5568;
        margin: 15px 0 10px 0;
    }
    
    .success {
        color: #48bb78;
        font-weight: 600;
    }
    
    .error {
        color: #f56565;
        font-weight: 600;
    }
    
    .warning {
        color: #ed8936;
        font-weight: 600;
    }
    
    .walk-trace {
        background: #f7fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 15px;
        margin-top: 10px;
    }
    
    .walk-step {
        font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        font-size: 0.85rem;
        margin-bottom: 8px;
        padding: 5px;
        background: white;
        border-radius: 4px;
        border-left: 3px solid #667eea;
    }
    
    .instruction-result {
        background: #f7fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 15px;
        margin-bottom: 15px;
    }
    
    .translation-result {
        margin-left: 20px;
        margin-top: 8px;
        font-size: 0.9rem;
        color: #4a5568;
    }
    
    .tlb-entries {
        background: #f7fafc;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 15px;
        margin-top: 10px;
    }
    
    .tlb-entry {
        background: white;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        padding: 10px;
        margin-bottom: 8px;
        font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        font-size: 0.85rem;
    }
    
    .tlb-entry:last-child {
        margin-bottom: 0;
    }
`;
document.head.appendChild(style);
