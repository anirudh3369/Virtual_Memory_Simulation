
/**
 * Enhanced Multi-Process Memory Animation Controller
 * Shows detailed memory management with realistic allocation patterns
 */

class MultiProcessAnimationController {
    constructor(canvas, processData) {
        console.log('MultiProcessAnimationController constructor called');
        console.log('Canvas:', canvas);
        console.log('Process data:', processData);
        
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        
        if (!this.ctx) {
            console.error('Failed to get 2D context from canvas');
            return;
        }
        
        console.log('Canvas context obtained successfully');
        this.processData = processData || { processes: {}, physical_memory: {} };
        
        this.animationState = {
            currentStep: 0,
            isPlaying: false,
            isPaused: false,
            animationSpeed: 1000, // Reduced from 2000ms to 1000ms for faster animation
            lastStepTime: 0
        };
        
        this.layout = {
            width: canvas.width,
            height: canvas.height,
            margin: 50,
            processArea: { x: 50, y: 50, width: 320, height: 240 },
            virtualMemoryArea: { x: 420, y: 50, width: 320, height: 240 },
            physicalMemoryArea: { x: 790, y: 50, width: 320, height: 240 },
            allocationTimeline: { x: 50, y: 320, width: 1020, height: 100 },
            executionArea: { x: 50, y: 450, width: 1020, height: 180 },
            statsArea: { x: 50, y: 660, width: 1020, height: 220 },
            pageTableArea: { x: 50, y: 910, width: 1020, height: 120 }
        };
        
        this.colors = {
            background: '#f8fafc',
            border: '#e2e8f0',
            text: '#2d3748',
            process: '#667eea',
            virtualMemory: '#764ba2',
            physicalMemory: '#48bb78',
            execution: '#ed8936',
            free: '#c6f6d5',
            allocated: '#fed7d7',
            shared: '#c6d3fd',
            highlight: '#f56565',
            success: '#48bb78',
            warning: '#ed8936',
            error: '#f56565',
            info: '#4299e1',
            process1: '#667eea',
            process2: '#764ba2',
            process3: '#48bb78',
            process4: '#ed8936',
            process5: '#9f7aea',
            process6: '#f09383',
            stack: '#ff6b6b',
            heap: '#4ecdc4',
            code: '#45b7d1',
            data: '#96ceb4'
        };
        
        this.animationQueue = [];
        this.processColors = [
            this.colors.process1, this.colors.process2, this.colors.process3,
            this.colors.process4, this.colors.process5, this.colors.process6
        ];
        
        console.log('Initializing animation...');
        this.initializeAnimation();
        this.setupAnimationLoop();
        console.log('Animation controller initialization complete');
    }
    
    initializeAnimation() {
        console.log('initializeAnimation called');
        try {
            this.clearCanvas();
            this.drawStaticLayout();
            this.drawTestPattern(); // Add a test pattern to verify canvas works
            this.prepareAnimationSequence();
            console.log('Animation initialization complete');
            
            // Force a redraw to make sure everything is visible
            this.drawStaticLayout();
            this.drawTestPattern();
            
        } catch (error) {
            console.error('Error in initializeAnimation:', error);
        }
    }
    
    clearCanvas() {
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    drawStaticLayout() {
        this.drawArea('Processes & Virtual Address Spaces', this.layout.processArea, this.colors.process);
        this.drawArea('Virtual Memory Allocation', this.layout.virtualMemoryArea, this.colors.virtualMemory);
        this.drawArea('Physical Memory Management', this.layout.physicalMemoryArea, this.colors.physicalMemory);
        this.drawArea('Memory Allocation Timeline', this.layout.allocationTimeline, this.colors.execution);
        this.drawArea('Process Execution Flow', this.layout.executionArea, this.colors.process);
        this.drawArea('Memory Statistics & Performance', this.layout.statsArea, this.colors.virtualMemory);
        this.drawArea('Page Table Walks & TLB Operations', this.layout.pageTableArea, this.colors.physicalMemory);
        
        this.drawConnections();
        this.drawInitialMemoryState();
    }
    
    drawArea(label, bounds, color) {
        const gradient = this.ctx.createLinearGradient(bounds.x, bounds.y, bounds.x + bounds.width, bounds.y + bounds.height);
        gradient.addColorStop(0, color + '15');
        gradient.addColorStop(1, color + '05');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
        
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 16px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, bounds.x + bounds.width / 2, bounds.y + 25);
    }
    
    drawConnections() {
        this.ctx.strokeStyle = this.colors.border;
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([8, 4]);
        
        this.drawArrow(
            this.layout.processArea.x + this.layout.processArea.width,
            this.layout.processArea.y + this.layout.processArea.height / 2,
            this.layout.virtualMemoryArea.x,
            this.layout.virtualMemoryArea.y + this.layout.virtualMemoryArea.height / 2,
            'VM Allocation'
        );
        
        this.drawArrow(
            this.layout.virtualMemoryArea.x + this.layout.virtualMemoryArea.width,
            this.layout.virtualMemoryArea.y + this.layout.virtualMemoryArea.height / 2,
            this.layout.physicalMemoryArea.x,
            this.layout.physicalMemoryArea.y + this.layout.physicalMemoryArea.height / 2,
            'Page Mapping'
        );
    }
    
    drawArrow(x1, y1, x2, y2, label) {
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();
        
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const arrowLength = 12;
        const arrowAngle = Math.PI / 6;
        
        this.ctx.beginPath();
        this.ctx.moveTo(x2, y2);
        this.ctx.lineTo(
            x2 - arrowLength * Math.cos(angle - arrowAngle),
            y2 - arrowLength * Math.sin(angle - arrowAngle)
        );
        this.ctx.moveTo(x2, y2);
        this.ctx.lineTo(
            x2 - arrowLength * Math.cos(angle + arrowAngle),
            y2 - arrowLength * Math.sin(angle + arrowAngle)
        );
        this.ctx.stroke();
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '12px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 - 25);
    }
    
    drawInitialMemoryState() {
        this.drawPhysicalMemoryState();
        this.drawMemoryStatistics();
    }
    
    drawPhysicalMemoryState() {
        const area = this.layout.physicalMemoryArea;
        const startX = area.x + 20;
        const startY = area.y + 70; // Increased from 60 to 70 to give more space from title
        const pageSize = 6; // Reduced from 8 to 6 to fit more pages
        const pagesPerRow = 25; // Increased from 20 to 25 to fit more pages per row
        
        for (let i = 0; i < 100; i++) {
            const row = Math.floor(i / pagesPerRow);
            const col = i % pagesPerRow;
            const x = startX + (col * (pageSize + 1));
            const y = startY + (row * (pageSize + 1));
            
            this.ctx.fillStyle = this.colors.free;
            this.ctx.fillRect(x, y, pageSize, pageSize);
            this.ctx.strokeStyle = this.colors.border;
            this.ctx.lineWidth = 0.5;
            this.ctx.strokeRect(x, y, pageSize, pageSize);
        }
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 12px Inter'; // Reduced from 14px to 12px
        this.ctx.textAlign = 'left';
        this.ctx.fillText('Physical Memory: 1024 pages (4MB)', startX, startY - 30); // Moved from -25 to -30
        this.ctx.fillText('Page Size: 4KB', startX, startY + 100); // Moved from 120 to 100
    }
    
    drawMemoryStatistics() {
        const area = this.layout.statsArea;
        const startX = area.x + 20;
        const startY = area.y + 25;
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 14px Inter'; // Reduced from 16px to 14px
        this.ctx.textAlign = 'left';
        
        this.ctx.fillText('Memory Statistics:', startX, startY);
        this.ctx.fillText('• Total Physical Memory: 4MB (1024 pages)', startX, startY + 25); // Fixed spacing
        this.ctx.fillText('• Page Size: 4KB', startX, startY + 45); // Fixed spacing
        this.ctx.fillText('• Virtual Address Space: 4GB per process', startX, startY + 65); // Fixed spacing
        this.ctx.fillText('• TLB Size: 16 entries', startX, startY + 85); // Fixed spacing
        this.ctx.fillText('• Memory Management: Paging with TLB optimization', startX, startY + 105); // Fixed spacing
        this.ctx.fillText('• Process Isolation: Virtual memory protection', startX, startY + 125); // Fixed spacing
        this.ctx.fillText('• Page Replacement: LRU algorithm', startX, startY + 145); // Fixed spacing
        this.ctx.fillText('• Memory Fragmentation: External fragmentation minimized', startX, startY + 165); // Fixed spacing
    }
    
    prepareAnimationSequence() {
        console.log('prepareAnimationSequence called');
        console.log('processData:', this.processData);
        this.animationQueue = [];
        
        if (this.processData.processes && Object.keys(this.processData.processes).length > 0) {
            console.log('Processes found, preparing animations...');
            this.prepareProcessCreationAnimation();
            this.prepareMemoryAllocationAnimation();
            this.prepareExecutionAnimation();
            console.log('Animation queue prepared with', this.animationQueue.length, 'steps');
        } else {
            console.log('No processes found, showing message');
            this.animationQueue.push({
                type: 'message',
                data: { text: 'No processes to animate. Create processes to see detailed memory management.', x: this.canvas.width / 2, y: this.canvas.height / 2 }
            });
        }
    }
    
    prepareProcessCreationAnimation() {
        const processes = Object.values(this.processData.processes);
        
        processes.forEach((processData, index) => {
            const process = processData.process;
            const color = this.processColors[index % this.processColors.length];
            
            this.animationQueue.push({
                type: 'create_process_detailed',
                data: {
                    pid: process.pid,
                    name: process.name,
                    color: color,
                    x: this.layout.processArea.x + 20,
                    y: this.layout.processArea.y + 50 + (index * 60),
                    memoryUsage: process.memory_usage
                }
            });
        });
    }
    
    prepareMemoryAllocationAnimation() {
        const processes = Object.values(this.processData.processes);
        const physicalMemory = this.processData.physical_memory;
        
        processes.forEach((processData, index) => {
            const process = processData.process;
            const color = this.processColors[index % this.processColors.length];
            
            if (process.memory_usage > 0) {
                this.animationQueue.push({
                    type: 'allocate_virtual_memory_detailed',
                    data: {
                        pid: process.pid,
                        pages: process.memory_usage,
                        color: color,
                        x: this.layout.virtualMemoryArea.x + 20,
                        y: this.layout.virtualMemoryArea.y + 50 + (index * 50)
                    }
                });
                
                this.animationQueue.push({
                    type: 'allocate_physical_memory_detailed',
                    data: {
                        pid: process.pid,
                        pages: process.memory_usage,
                        color: color,
                        physicalMemory: physicalMemory
                    }
                });
            }
        });
    }
    
    prepareExecutionAnimation() {
        const processes = Object.values(this.processData.processes);
        
        processes.forEach((processData, index) => {
            const process = processData.process;
            const color = this.processColors[index % this.processColors.length];
            
            // Arrange in 2 columns: even indices in left column, odd indices in right column
            const column = index % 2;
            const row = Math.floor(index / 2);
            
            const x = this.layout.executionArea.x + 20 + (column * 520); // 520px spacing between columns
            const y = this.layout.executionArea.y + 50 + (row * 80); // Increased spacing from 50 to 80
            
            this.animationQueue.push({
                type: 'execute_process_detailed',
                data: {
                    pid: process.pid,
                    name: process.name,
                    color: color,
                    x: x,
                    y: y
                }
            });
        });
    }
    
    setupAnimationLoop() {
        console.log('Setting up animation loop...');
        const animate = (timestamp) => {
            // Initialize lastStepTime if it's 0 (first run)
            if (this.animationState.lastStepTime === 0) {
                this.animationState.lastStepTime = timestamp;
            }
            
            if (this.animationState.isPlaying && !this.animationState.isPaused) {
                if (timestamp - this.animationState.lastStepTime >= this.animationState.animationSpeed) {
                    console.log('Executing animation step at timestamp:', timestamp);
                    this.nextStep();
                    this.animationState.lastStepTime = timestamp;
                }
            }
            
            if (this.animationState.isPlaying) {
                requestAnimationFrame(animate);
            }
        };
        
        this.animationLoop = animate;
        console.log('Animation loop setup complete');
    }
    
    nextStep() {
        console.log('nextStep called, queue length:', this.animationQueue.length);
        if (this.animationQueue.length > 0) {
            const animation = this.animationQueue.shift();
            console.log('Executing animation:', animation.type);
            this.executeAnimation(animation);
            
            // Show progress
            const totalSteps = this.animationQueue.length + 1; // +1 for current step
            const currentStep = totalSteps - this.animationQueue.length;
            this.drawMessage(`Step ${currentStep}/${totalSteps}`, this.canvas.width / 2, this.canvas.height - 70, this.colors.info);
            
            // If this was the last step, stop the animation
            if (this.animationQueue.length === 0) {
                console.log('Animation queue empty, stopping animation');
                this.animationState.isPlaying = false;
                this.drawMessage('Animation Complete!', this.canvas.width / 2, this.canvas.height - 50, this.colors.success);
            }
        } else {
            console.log('Animation queue empty, stopping animation');
            this.animationState.isPlaying = false;
            this.drawMessage('Animation Complete!', this.canvas.width / 2, this.canvas.height - 50, this.colors.success);
        }
    }
    
    executeAnimation(animation) {
        switch (animation.type) {
            case 'create_process_detailed':
                this.animateProcessCreationDetailed(animation.data);
                break;
            case 'allocate_virtual_memory_detailed':
                this.animateVirtualMemoryAllocationDetailed(animation.data);
                break;
            case 'allocate_physical_memory_detailed':
                this.animatePhysicalMemoryAllocationDetailed(animation.data);
                break;
            case 'execute_process_detailed':
                this.animateProcessExecutionDetailed(animation.data);
                break;
            case 'message':
                this.drawMessage(animation.data.text, animation.data.x, animation.data.y, this.colors.text);
                break;
        }
    }
    
    animateProcessCreationDetailed(data) {
        this.ctx.fillStyle = data.color;
        this.ctx.fillRect(data.x, data.y, 200, 40);
        
        this.ctx.strokeStyle = this.colors.border;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(data.x, data.y, 200, 40);
        
        this.ctx.fillStyle = 'white';
        this.ctx.font = 'bold 13px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`PID: ${data.pid} - ${data.name}`, data.x + 8, data.y + 18);
        this.ctx.fillText(`Memory: ${data.memoryUsage} pages (${data.memoryUsage * 4}KB)`, data.x + 8, data.y + 35);
        
        // Position the message properly between the process card and the area title
        const messageY = data.y - 15; // Position closer to the process card
        this.drawMessage(`Created Process ${data.pid}`, data.x + 100, messageY, this.colors.success);
    }
    
    animateVirtualMemoryAllocationDetailed(data) {
        const vmX = data.x;
        const vmY = data.y;
        
        this.ctx.fillStyle = data.color + '40';
        this.ctx.fillRect(vmX, vmY, 180, 35);
        
        this.ctx.strokeStyle = data.color;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(vmX, vmY, 180, 35);
        
        // Draw memory breakdown
        const stack = Math.floor(data.pages * 0.2);
        const heap = Math.floor(data.pages * 0.4);
        const code = Math.floor(data.pages * 0.2);
        const dataSeg = Math.floor(data.pages * 0.2);
        
        let currentX = vmX + 5;
        
        this.ctx.fillStyle = this.colors.stack;
        this.ctx.fillRect(currentX, vmY + 5, stack * 2, 25);
        currentX += stack * 2 + 2;
        
        this.ctx.fillStyle = this.colors.heap;
        this.ctx.fillRect(currentX, vmY + 5, heap * 2, 25);
        currentX += heap * 2 + 2;
        
        this.ctx.fillStyle = this.colors.code;
        this.ctx.fillRect(currentX, vmY + 5, code * 2, 25);
        currentX += code * 2 + 2;
        
        this.ctx.fillStyle = this.colors.data;
        this.ctx.fillRect(currentX, vmY + 5, dataSeg * 2, 25);
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 10px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('S', vmX + 5 + (stack * 1), vmY + 22);
        this.ctx.fillText('H', vmX + 5 + (stack * 2) + 2 + (heap * 1), vmY + 22);
        this.ctx.fillText('C', vmX + 5 + (stack * 2) + 2 + (heap * 2) + 2 + (code * 1), vmY + 22);
        this.ctx.fillText('D', vmX + 5 + (stack * 2) + 2 + (heap * 2) + 2 + (code * 2) + 2 + (dataSeg * 1), vmY + 22);
        
        // Position the message properly between the VM card and the area title
        const messageY = vmY - 15; // Position closer to the VM card
        this.drawMessage(`VM: ${data.pages} pages`, vmX + 90, messageY, this.colors.success);
    }
    
    animatePhysicalMemoryAllocationDetailed(data) {
        const area = this.layout.physicalMemoryArea;
        const startX = area.x + 20;
        const startY = area.y + 70; // Match the drawPhysicalMemoryState
        const pageSize = 6; // Match the drawPhysicalMemoryState
        const pagesPerRow = 25; // Match the drawPhysicalMemoryState
        
        // Allocate pages in scattered pattern but ensure they stay within bounds
        for (let i = 0; i < data.pages; i++) {
            const pageNum = Math.floor(Math.random() * 100); // Keep within 100 pages
            const row = Math.floor(pageNum / pagesPerRow);
            const col = pageNum % pagesPerRow;
            const x = startX + (col * (pageSize + 1));
            const y = startY + (row * (pageSize + 1));
            
            // Ensure the page doesn't go outside the area bounds
            if (x + pageSize <= area.x + area.width - 20 && y + pageSize <= area.y + area.height - 20) {
                this.ctx.fillStyle = data.color;
                this.ctx.fillRect(x, y, pageSize, pageSize);
                this.ctx.strokeStyle = this.colors.border;
                this.ctx.lineWidth = 1;
                this.ctx.strokeRect(x, y, pageSize, pageSize);
            }
        }
        
        // Position the message to avoid overlapping with the "Physical Memory Management" heading
        // The heading is at area.y + 25, so place the message below it but above the memory grid
        const messageY = area.y + 45; // Position below the heading but above the memory grid
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '12px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`PM: ${data.pages} pages allocated`, startX, messageY);
    }
    
    animateProcessExecutionDetailed(data) {
        const execX = data.x;
        const execY = data.y;
        
        this.ctx.strokeStyle = data.color;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(execX, execY);
        this.ctx.lineTo(execX + 200, execY);
        this.ctx.stroke();
        
        const steps = ['Start', 'Memory Access', 'TLB Lookup', 'Page Walk', 'Physical Access'];
        steps.forEach((step, index) => {
            const stepX = execX + (index * 40);
            this.ctx.fillStyle = data.color;
            this.ctx.beginPath();
            this.ctx.arc(stepX, execY, 4, 0, 2 * Math.PI);
            this.ctx.fill();
            
            this.ctx.fillStyle = this.colors.text;
            this.ctx.font = 'bold 9px Inter';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(step, stepX, execY - 12);
        });
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 10px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`${data.name} executing...`, execX, execY - 25);
        
        // Add additional execution details with proper spacing
        this.ctx.fillStyle = data.color + '20';
        this.ctx.fillRect(execX, execY + 10, 200, 18);
        this.ctx.strokeStyle = data.color;
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(execX, execY + 10, 200, 18);
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = 'bold 8px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`Process ${data.pid} memory access pattern:`, execX + 4, execY + 22);
        this.ctx.fillText(`• Stack: 2-3 pages • Heap: 4-6 pages • Code: 1-2 pages`, execX + 4, execY + 30);
    }
    
    drawMessage(text, x, y, color) {
        this.ctx.fillStyle = color;
        this.ctx.font = 'bold 14px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(text, x, y);
    }
    
    play() {
        console.log('=== PLAY METHOD CALLED ===');
        console.log('Current animation state:', this.animationState);
        console.log('Animation queue length:', this.animationQueue.length);
        console.log('Canvas:', this.canvas);
        console.log('Context:', this.ctx);
        
        try {
            // Always recreate the animation sequence when playing
            console.log('Recreating animation sequence...');
            this.prepareAnimationSequence();
            console.log('Animation sequence prepared, queue length:', this.animationQueue.length);
            
            // Store the total number of steps for progress tracking
            this.totalSteps = this.animationQueue.length;
            this.currentStep = 0;
            
            // Reset animation state
            this.animationState.isPlaying = true;
            this.animationState.isPaused = false;
            this.animationState.lastStepTime = 0;
            this.animationState.currentStep = 0;
            
            console.log('Animation state reset, isPlaying:', this.animationState.isPlaying);
            console.log('Starting animation with', this.animationQueue.length, 'steps...');
            console.log('Total steps for progress tracking:', this.totalSteps);
            
            // Clear any existing messages and redraw
            this.clearCanvas();
            this.drawStaticLayout();
            
            // Show playing indicator - moved up to avoid overlapping
            this.drawMessage('Animation Playing...', this.canvas.width / 2, this.canvas.height - 50, this.colors.success);
            
            // Use the simpler manual step execution instead of requestAnimationFrame
            console.log('Using manual step execution for reliability');
            console.log('About to call executeNextStep...');
            this.executeNextStep();
            console.log('executeNextStep called successfully');
            
            console.log('=== PLAY METHOD COMPLETED ===');
            
        } catch (error) {
            console.error('Error in play() method:', error);
            console.error('Error stack:', error.stack);
        }
    }
    
    executeNextStep() {
        console.log('executeNextStep called, queue length:', this.animationQueue.length);
        console.log('Animation state - isPlaying:', this.animationState.isPlaying, 'isPaused:', this.animationState.isPaused);
        
        // Check if we should continue
        if (this.animationQueue.length > 0 && this.animationState.isPlaying && !this.animationState.isPaused) {
            const animation = this.animationQueue.shift();
            this.currentStep++; // Increment the current step
            
            console.log('Executing animation step manually:', animation.type);
            console.log('Progress: Step', this.currentStep, 'of', this.totalSteps);
            this.executeAnimation(animation);
            
            // Show progress - positioned to avoid overlapping with other elements
            this.drawMessage(`Step ${this.currentStep}/${this.totalSteps}`, this.canvas.width / 2, this.canvas.height - 90, this.colors.info);
            
            // Schedule next step
            console.log('Scheduling next step in', this.animationState.animationSpeed, 'ms');
            console.log('Queue length after step:', this.animationQueue.length);
            
            setTimeout(() => {
                console.log('Timeout callback - checking if should continue...');
                console.log('isPlaying:', this.animationState.isPlaying, 'isPaused:', this.animationState.isPaused);
                console.log('Queue length in timeout:', this.animationQueue.length);
                
                if (this.animationState.isPlaying && !this.animationState.isPaused && this.animationQueue.length > 0) {
                    console.log('Continuing animation...');
                    this.executeNextStep();
                } else {
                    console.log('Animation stopped, paused, or queue empty');
                    if (this.animationQueue.length === 0) {
                        this.animationState.isPlaying = false;
                        this.drawMessage('Animation Complete!', this.canvas.width / 2, this.canvas.height - 70, this.colors.success);
                    }
                }
            }, this.animationState.animationSpeed);
        } else {
            console.log('Animation complete or stopped');
            console.log('Final queue length:', this.animationQueue.length);
            this.animationState.isPlaying = false;
            this.drawMessage('Animation Complete!', this.canvas.width / 2, this.canvas.height - 70, this.colors.success);
        }
    }
    
    // Force execute one step for testing
    forceStep() {
        console.log('Force step called');
        if (this.animationQueue.length > 0) {
            const animation = this.animationQueue.shift();
            console.log('Force executing animation:', animation.type);
            this.executeAnimation(animation);
            return true;
        } else {
            console.log('No steps to force execute');
            return false;
        }
    }
    
    pause() {
        console.log('Animation pause() called');
        this.animationState.isPaused = true;
        
        // Show pause indicator
        this.drawMessage('Animation Paused', this.canvas.width / 2, this.canvas.height - 50, this.colors.warning);
    }
    
    stop() {
        console.log('Animation stop() called');
        this.animationState.isPlaying = false;
        this.animationState.isPaused = false;
        this.animationState.currentStep = 0;
        
        // Show stop indicator
        this.drawMessage('Animation Stopped', this.canvas.width / 2, this.canvas.height - 50, this.colors.error);
        
        // Reset to initial state
        setTimeout(() => {
            this.initializeAnimation();
        }, 1000);
    }
    
    reset() {
        console.log('Animation reset() called');
        this.animationState.isPlaying = false;
        this.animationState.isPaused = false;
        this.animationState.currentStep = 0;
        
        // Clear the animation queue and recreate it
        this.animationQueue = [];
        this.prepareAnimationSequence();
        
        // Reset the canvas
        this.initializeAnimation();
        
        console.log('Animation reset complete with', this.animationQueue.length, 'steps');
    }
    
    step() {
        console.log('Animation step() called');
        
        // If no animation steps, recreate them
        if (this.animationQueue.length === 0) {
            console.log('No animation steps, recreating animation sequence...');
            this.prepareAnimationSequence();
        }
        
        if (this.animationQueue.length > 0) {
            console.log('Executing next animation step...');
            this.nextStep();
        } else {
            console.log('No animation steps remaining');
            this.drawMessage('No more steps - animation complete!', this.canvas.width / 2, this.canvas.height - 50, this.colors.warning);
        }
    }
    
    destroy() {
        this.stop();
        this.canvas = null;
        this.ctx = null;
    }
    
    updateProcessData(newProcessData) {
        console.log('updateProcessData called with:', newProcessData);
        this.processData = newProcessData;
        console.log('Resetting animation with new data...');
        this.reset();
    }
    
    getStatus() {
        return {
            isPlaying: this.animationState.isPlaying,
            isPaused: this.animationState.isPaused,
            queueLength: this.animationQueue.length,
            currentStep: this.animationState.currentStep,
            animationSpeed: this.animationState.animationSpeed
        };
    }
    
    debugStatus() {
        console.log('=== Animation Status ===');
        console.log('State:', this.animationState);
        console.log('Queue length:', this.animationQueue.length);
        console.log('Queue contents:', this.animationQueue);
        console.log('Canvas:', this.canvas);
        console.log('Context:', this.ctx);
        console.log('=======================');
    }

    drawTestPattern() {
        console.log('Drawing test pattern...');
        try {
            // Draw a simple test pattern to verify canvas is working
            this.ctx.fillStyle = '#ff0000';
            this.ctx.fillRect(10, 10, 50, 50);
            
            this.ctx.fillStyle = '#00ff00';
            this.ctx.fillRect(70, 10, 50, 50);
            
            this.ctx.fillStyle = '#0000ff';
            this.ctx.fillRect(130, 10, 50, 50);
            
            console.log('Test pattern drawn successfully');
        } catch (error) {
            console.error('Error drawing test pattern:', error);
        }
    }

    // Simple test animation to verify the system works
    testSimpleAnimation() {
        console.log('Testing simple animation...');
        
        // Create a simple test animation
        this.animationQueue = [
            {
                type: 'message',
                data: { text: 'Test Step 1', x: this.canvas.width / 2, y: this.canvas.height / 2 - 40 }
            },
            {
                type: 'message',
                data: { text: 'Test Step 2', x: this.canvas.width / 2, y: this.canvas.height / 2 }
            },
            {
                type: 'message',
                data: { text: 'Test Step 3', x: this.canvas.width / 2, y: this.canvas.height / 2 + 40 }
            }
        ];
        
        console.log('Test animation queue created with', this.animationQueue.length, 'steps');
        
        // Start the test animation
        this.animationState.isPlaying = true;
        this.animationState.isPaused = false;
        console.log('Starting test animation...');
        this.executeNextStep();
        console.log('Test animation started');
    }
    
    // Test the actual play method
    testPlayMethod() {
        console.log('=== TESTING PLAY METHOD ===');
        console.log('Current state before test:', this.getStatus());
        
        // Simulate what the play button does
        this.prepareAnimationSequence();
        console.log('Animation sequence prepared, queue length:', this.animationQueue.length);
        
        // Store total steps for progress tracking
        this.totalSteps = this.animationQueue.length;
        this.currentStep = 0;
        
        this.animationState.isPlaying = true;
        this.animationState.isPaused = false;
        console.log('Animation state set, isPlaying:', this.animationState.isPlaying);
        console.log('Total steps for progress tracking:', this.totalSteps);
        
        this.executeNextStep();
        console.log('executeNextStep called, final state:', this.getStatus());
    }
}
