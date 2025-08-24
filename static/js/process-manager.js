/**
 * Process Manager Frontend Controller
 * Handles multi-process simulation UI and interactions
 */

class ProcessManager {
    constructor() {
        this.processes = new Map();
        this.currentProcessId = null;
        this.animationController = null;
        this.currentProcessData = null;
        this.refreshTimeout = null;
        this.initializeEventListeners();
        this.refreshProcesses(); // Initial refresh
    }

    initializeEventListeners() {
        console.log('Initializing event listeners...');
        try {
            // Process management buttons
            const createBtn = document.getElementById('create-process');
            const terminateBtn = document.getElementById('terminate-process');
            const refreshBtn = document.getElementById('refresh-processes');
            const simulateBtn = document.getElementById('simulate-process-access');
            
            console.log('Found buttons:', { createBtn, terminateBtn, refreshBtn, simulateBtn });
            
            if (createBtn) createBtn.addEventListener('click', () => this.createProcess());
            if (terminateBtn) terminateBtn.addEventListener('click', () => this.terminateProcess());
            if (refreshBtn) refreshBtn.addEventListener('click', () => this.refreshProcesses());
            if (simulateBtn) simulateBtn.addEventListener('click', () => this.simulateProcessAccess());
            
            // Animation controls
            this.setupAnimationControls();
            console.log('Event listeners initialized successfully');
        } catch (error) {
            console.error('Error initializing event listeners:', error);
        }
    }

    setupAnimationControls() {
        console.log('Setting up animation controls...');
        try {
            // Add animation controls to the multi-process tab
            const multiProcessTab = document.getElementById('multi-process-tab');
            console.log('Multi-process tab found:', multiProcessTab);
            
            if (!multiProcessTab) {
                console.error('Multi-process tab not found!');
                return;
            }
            
            // Create animation controls section
            const animationControls = document.createElement('div');
            animationControls.className = 'animation-controls';
            animationControls.innerHTML = `
                <h3>Multi-Process Memory Animation</h3>
                <div class="animation-buttons">
                    <button id="play-animation" class="btn btn-primary" style="padding: 8px 16px; font-size: 0.85rem;">
                        <i class="fas fa-play"></i> Play
                    </button>
                    <button id="pause-animation" class="btn btn-secondary" style="padding: 8px 16px; font-size: 0.85rem;">
                        <i class="fas fa-pause"></i> Pause
                    </button>
                    <button id="stop-animation" class="btn btn-secondary" style="padding: 8px 16px; font-size: 0.85rem;">
                        <i class="fas fa-stop"></i> Stop
                    </button>
                    <button id="step-animation" class="btn btn-secondary" style="padding: 8px 16px; font-size: 0.85rem;">
                        <i class="fas fa-step-forward"></i> Step
                    </button>
                    <button id="reset-animation" class="btn btn-secondary" style="padding: 8px 16px; font-size: 0.85rem;">
                        <i class="fas fa-redo"></i> Reset
                    </button>
                </div>
                <div class="animation-canvas-container">
                    <canvas id="multi-process-canvas" width="1400" height="900" style="border: 2px solid #333; background: #f8fafc;"></canvas>
                </div>
            `;
            
            // Insert animation controls after the physical memory overview
            const physicalMemoryOverview = multiProcessTab.querySelector('.physical-memory-overview');
            console.log('Physical memory overview found:', physicalMemoryOverview);
            
            if (physicalMemoryOverview) {
                physicalMemoryOverview.parentNode.insertBefore(animationControls, physicalMemoryOverview.nextSibling);
                console.log('Animation controls inserted into DOM');
            } else {
                console.error('Physical memory overview not found, appending to tab');
                multiProcessTab.appendChild(animationControls);
            }
            
            // Add animation control event listeners
            const playBtn = document.getElementById('play-animation');
            const pauseBtn = document.getElementById('pause-animation');
            const stopBtn = document.getElementById('stop-animation');
            const stepBtn = document.getElementById('step-animation');
            const resetBtn = document.getElementById('reset-animation');
            
            console.log('Animation buttons found:', { playBtn, pauseBtn, stopBtn, stepBtn, resetBtn });
            
            if (playBtn) playBtn.addEventListener('click', () => this.playAnimation());
            if (pauseBtn) pauseBtn.addEventListener('click', () => this.pauseAnimation());
            if (stopBtn) stopBtn.addEventListener('click', () => this.stopAnimation());
            if (stepBtn) stepBtn.addEventListener('click', () => this.stepAnimation());
            if (resetBtn) resetBtn.addEventListener('click', () => this.resetAnimation());
            
            // Initialize animation controller
            this.initializeAnimationController();
            console.log('Animation controls setup complete');
        } catch (error) {
            console.error('Error setting up animation controls:', error);
        }
    }

    initializeAnimationController() {
        // Wait a bit for the DOM to be fully ready
        setTimeout(() => {
            const canvas = document.getElementById('multi-process-canvas');
            if (canvas) {
                console.log('Canvas found, initializing animation controller...');
                
                // Create sample process data for testing animation
                const sampleProcessData = {
                    processes: {
                        1: {
                            process: {
                                pid: 1,
                                name: "Sample Process 1",
                                memory_usage: 8
                            }
                        },
                        2: {
                            process: {
                                pid: 2,
                                name: "Sample Process 2", 
                                memory_usage: 12
                            }
                        },
                        3: {
                            process: {
                                pid: 3,
                                name: "Sample Process 3",
                                memory_usage: 6
                            }
                        }
                    },
                    physical_memory: {
                        total_pages: 1024,
                        free_pages: 998,
                        allocated_pages: 26
                    }
                };
                
                this.animationController = new MultiProcessAnimationController(canvas, sampleProcessData);
                console.log('Animation controller initialized successfully with sample data');
            } else {
                console.error('Multi-process canvas not found - animation controls may not be set up properly');
            }
        }, 100);
    }

    async createProcess() {
        try {
            const name = prompt('Enter process name (optional):') || null;
            
            const response = await fetch('/api/processes/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ name })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification(`Process ${result.pid} created successfully`, 'success');
                await this.refreshProcesses();
            } else {
                this.showNotification(`Failed to create process: ${result.error}`, 'error');
            }
        } catch (error) {
            this.showNotification(`Error creating process: ${error.message}`, 'error');
        }
    }

    async terminateProcess() {
        try {
            const pid = prompt('Enter Process ID to terminate:');
            if (!pid) return;
            
            const response = await fetch('/api/processes/terminate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ pid: parseInt(pid) })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification(`Process ${pid} terminated successfully`, 'success');
                await this.refreshProcesses();
            } else {
                this.showNotification(`Failed to terminate process: ${result.error}`, 'error');
            }
        } catch (error) {
            this.showNotification(`Error terminating process: ${error.message}`, 'error');
        }
    }

    async simulateProcessAccess() {
        try {
            const processId = document.getElementById('process-id').value;
            const virtualAddress = document.getElementById('process-virtual-address').value;
            
            if (!processId) {
                this.showNotification('Please select a process', 'warning');
                return;
            }
            
            const response = await fetch('/api/processes/simulate', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    pid: parseInt(processId),
                    virtual_address: virtualAddress
                })
            });
            
            const result = await response.json();
            
            if (result.success) {
                this.showNotification(`Memory access simulated for process ${processId}`, 'success');
                await this.refreshProcesses();
                
                // Show detailed results
                this.showSimulationResults(result.result);
            } else {
                this.showNotification(`Failed to simulate access: ${result.error}`, 'error');
            }
        } catch (error) {
            this.showNotification(`Error simulating access: ${error.message}`, 'error');
        }
    }

    showSimulationResults(result) {
        // Create a modal or update the UI to show detailed simulation results
        const message = `
            Process: ${result.process_name} (PID: ${result.process_id})
            Virtual Address: 0x${result.virtual_address.toString(16)}
            Physical Address: ${result.translation_successful ? '0x' + result.physical_address.toString(16) : 'N/A'}
            TLB Hit: ${result.tlb_hit ? 'Yes' : 'No'}
            Page Fault: ${result.page_fault ? 'Yes' : 'No'}
            Memory Usage: ${result.process_memory_usage} pages
        `;
        
        alert('Simulation Results:\n' + message);
    }

    async refreshProcesses() {
        // Debounce the refresh calls
        if (this.refreshTimeout) {
            clearTimeout(this.refreshTimeout);
        }
        
        this.refreshTimeout = setTimeout(async () => {
            try {
                const response = await fetch('/api/processes/state');
                const result = await response.json();
                
                if (result.success) {
                    this.currentProcessData = result.state; // Store current data
                    this.updateProcessesList(result.state.processes);
                    this.updatePhysicalMemoryStats(result.state.physical_memory);
                    this.updatePhysicalMemoryMap(result.state.physical_memory);
                    this.updateProcessDropdown(result.state.processes);
                    this.updateAnimation();
                } else {
                    this.showNotification(`Failed to refresh processes: ${result.error}`, 'error');
                }
            } catch (error) {
                this.showNotification(`Error refreshing processes: ${error.message}`, 'error');
            }
        }, 100); // 100ms debounce
    }

    updateProcessesList(processes) {
        const processesList = document.getElementById('processes-list');
        
        if (!processes || Object.keys(processes).length === 0) {
            processesList.innerHTML = '<p class="placeholder-text">No processes created yet. Create a process to start...</p>';
            return;
        }
        
        let html = '';
        Object.values(processes).forEach(processData => {
            const process = processData.process;
            const performance = processData.performance_metrics;
            
            html += `
                <div class="process-item">
                    <div class="process-header">
                        <h4>${process.name} (PID: ${process.pid})</h4>
                        <span class="process-status">Active</span>
                    </div>
                    <div class="process-details">
                        <p><strong>Memory Usage:</strong> ${process.memory_usage} pages (${process.memory_usage * 4}KB)</p>
                        <p><strong>Created:</strong> ${new Date(process.created_time * 1000).toLocaleString()}</p>
                        <p><strong>Last Access:</strong> ${new Date(process.last_access_time * 1000).toLocaleString()}</p>
                        <p><strong>TLB Hit Rate:</strong> ${performance.tlb_hit_rate.toFixed(1)}%</p>
                        <p><strong>Page Fault Rate:</strong> ${performance.page_fault_rate.toFixed(1)}%</p>
                    </div>
                </div>
            `;
        });
        
        processesList.innerHTML = html;
    }

    updatePhysicalMemoryStats(physicalMemory) {
        const statsContainer = document.getElementById('physical-memory-stats');
        const stats = physicalMemory.statistics;
        
        statsContainer.innerHTML = `
            <div class="memory-stats-grid">
                <div class="stat-card">
                    <h4>Total Pages</h4>
                    <p>${stats.total_pages}</p>
                </div>
                <div class="stat-card">
                    <h4>Allocated</h4>
                    <p>${stats.allocated_pages}</p>
                </div>
                <div class="stat-card">
                    <h4>Free</h4>
                    <p>${stats.free_pages}</p>
                </div>
                <div class="stat-card">
                    <h4>Shared</h4>
                    <p>${stats.shared_pages}</p>
                </div>
                <div class="stat-card">
                    <h4>Utilization</h4>
                    <p>${(stats.utilization * 100).toFixed(1)}%</p>
                </div>
            </div>
        `;
    }

    updatePhysicalMemoryMap(physicalMemory) {
        const mapContainer = document.getElementById('physical-memory-map');
        const pages = physicalMemory.pages;
        const totalPages = physicalMemory.statistics.total_pages;
        
        if (!pages || totalPages === 0) {
            mapContainer.innerHTML = '<p class="placeholder-text">Physical memory map will appear here...</p>';
            return;
        }
        
        // Create a visual representation of physical memory
        const pageSize = 8;
        const pagesPerRow = 20;
        const rows = Math.ceil(totalPages / pagesPerRow);
        
        let html = '<div class="memory-map-container">';
        html += '<h4>Physical Memory Map</h4>';
        html += '<div class="memory-map-grid">';
        
        for (let i = 0; i < totalPages; i++) {
            const pageAddr = 0x2000 + (i * 0x1000);
            const page = pages[pageAddr];
            const state = page ? page.state : 'free';
            
            html += `<div class="memory-page ${state}" title="Page ${i}: ${state}"></div>`;
        }
        
        html += '</div>';
        html += '<div class="memory-legend">';
        html += '<span class="legend-item"><span class="legend-color free"></span> Free</span>';
        html += '<span class="legend-item"><span class="legend-color allocated"></span> Allocated</span>';
        html += '<span class="legend-item"><span class="legend-color shared"></span> Shared</span>';
        html += '</div>';
        html += '</div>';
        
        mapContainer.innerHTML = html;
    }

    updateProcessDropdown(processes) {
        const dropdown = document.getElementById('process-id');
        
        // Clear existing options
        dropdown.innerHTML = '<option value="">Select Process</option>';
        
        if (processes) {
            Object.values(processes).forEach(processData => {
                const process = processData.process;
                const option = document.createElement('option');
                option.value = process.pid;
                option.textContent = `${process.name} (PID: ${process.pid})`;
                dropdown.appendChild(option);
            });
        }
    }

    updateAnimation() {
        console.log('updateAnimation called, animationController:', this.animationController);
        console.log('currentProcessData:', this.currentProcessData);
        if (this.animationController && this.currentProcessData) {
            console.log('Updating animation with process data...');
            // Update animation with current data without triggering another refresh
            this.animationController.updateProcessData(this.currentProcessData);
        } else {
            console.warn('Cannot update animation - missing controller or data');
        }
    }

    // Animation control methods
    playAnimation() {
        console.log('Play animation button clicked');
        if (this.animationController) {
            console.log('Starting animation...');
            console.log('Before play - Status:', this.animationController.getStatus());
            this.animationController.play();
            console.log('After play - Status:', this.animationController.getStatus());
            
            // Check if animation started
            setTimeout(() => {
                console.log('After 100ms - Status:', this.animationController.getStatus());
            }, 100);
        } else {
            console.error('No animation controller available');
        }
    }

    pauseAnimation() {
        console.log('pauseAnimation called');
        if (this.animationController) {
            this.animationController.pause();
        }
    }

    stopAnimation() {
        console.log('stopAnimation called');
        if (this.animationController) {
            this.animationController.stop();
        }
    }

    stepAnimation() {
        console.log('stepAnimation called');
        if (this.animationController) {
            this.animationController.step();
        }
    }

    resetAnimation() {
        console.log('resetAnimation called');
        if (this.animationController) {
            this.animationController.reset();
        }
    }
    
    testAnimation() {
        console.log('Test animation button clicked');
        console.log('Animation controller:', this.animationController);
        
        if (this.animationController) {
            console.log('Testing animation controller methods...');
            
            // Show current status
            const status = this.animationController.getStatus();
            console.log('Current animation status:', status);
            
            // Test basic functionality
            try {
                this.animationController.drawTestPattern();
                console.log('Test pattern drawn successfully');
                
                // Force a redraw
                this.animationController.clearCanvas();
                this.animationController.drawStaticLayout();
                this.animationController.drawTestPattern();
                
                // Show status on canvas
                this.animationController.drawMessage(
                    `Status: Playing=${status.isPlaying}, Queue=${status.queueLength}`, 
                    this.animationController.canvas.width / 2, 
                    this.animationController.canvas.height - 60, 
                    this.animationController.colors.info
                );
                
                // Test if we can execute a step
                if (status.queueLength > 0) {
                    console.log('Testing step execution...');
                    const stepExecuted = this.animationController.forceStep();
                    if (stepExecuted) {
                        this.animationController.drawMessage(
                            'Step executed successfully!', 
                            this.animationController.canvas.width / 2, 
                            this.animationController.canvas.height - 80, 
                            this.animationController.colors.success
                        );
                    }
                }
                
                console.log('Test completed successfully');
            } catch (error) {
                console.error('Error during test:', error);
            }
        } else {
            console.error('No animation controller available');
        }
    }

    simpleTestAnimation() {
        console.log('Simple test animation button clicked');
        console.log('Animation controller:', this.animationController);
        
        if (this.animationController) {
            console.log('Performing a simple test...');
            try {
                // Clear any previous drawings
                this.animationController.clearCanvas();
                
                // Draw a simple static layout
                this.animationController.drawStaticLayout();
                
                // Draw a message
                this.animationController.drawMessage(
                    'Simple Test: Static Layout Drawn',
                    this.animationController.canvas.width / 2,
                    this.animationController.canvas.height / 2,
                    this.animationController.colors.info
                );
                
                // Test the simple animation
                this.animationController.testSimpleAnimation();
                
                console.log('Simple test completed successfully');
            } catch (error) {
                console.error('Error during simple test:', error);
            }
        } else {
            console.error('No animation controller available for simple test');
        }
    }
    
    testPlayMethod() {
        console.log('Test play method button clicked');
        console.log('Animation controller:', this.animationController);
        
        if (this.animationController) {
            console.log('Testing play method directly...');
            try {
                // Test the play method directly
                this.animationController.testPlayMethod();
                console.log('Play method test completed');
            } catch (error) {
                console.error('Error during play method test:', error);
            }
        } else {
            console.error('No animation controller available for play method test');
        }
    }

    debugAnimation() {
        console.log('Debug animation button clicked');
        console.log('Animation controller:', this.animationController);
        
        if (this.animationController) {
            console.log('Opening debug console...');
            // In a real application, you would open a modal or a dedicated debug UI
            // For now, we'll just log to the console
            this.animationController.debugStatus();
        } else {
            console.error('No animation controller available for debugging');
        }
    }

    showNotification(message, type = 'info') {
        // Create a simple notification system
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 3000);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.processManager = new ProcessManager();
});
