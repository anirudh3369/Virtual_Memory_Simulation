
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
            animationSpeed: 2000,
            lastStepTime: 0
        };
        
        this.layout = {
            width: canvas.width,
            height: canvas.height,
            margin: 30,
            processArea: { x: 30, y: 30, width: 280, height: 200 },
            virtualMemoryArea: { x: 340, y: 30, width: 280, height: 200 },
            physicalMemoryArea: { x: 650, y: 30, width: 280, height: 200 },
            allocationTimeline: { x: 30, y: 260, width: 900, height: 120 },
            executionArea: { x: 30, y: 400, width: 900, height: 150 },
            statsArea: { x: 30, y: 570, width: 900, height: 120 },
            pageTableArea: { x: 30, y: 710, width: 900, height: 80 }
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
        this.ctx.font = 'bold 14px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, bounds.x + bounds.width / 2, bounds.y + 20);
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
        this.ctx.fillText(label, (x1 + x2) / 2, (y1 + y2) / 2 - 10);
    }
    
    drawInitialMemoryState() {
        this.drawPhysicalMemoryState();
        this.drawMemoryStatistics();
    }
    
    drawPhysicalMemoryState() {
        const area = this.layout.physicalMemoryArea;
        const startX = area.x + 20;
        const startY = area.y + 40;
        const pageSize = 6;
        const pagesPerRow = 15;
        
        for (let i = 0; i < 60; i++) {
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
        this.ctx.font = '10px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText('Physical Memory: 1024 pages (4MB)', startX, startY - 5);
        this.ctx.fillText('Page Size: 4KB', startX, startY + 80);
    }
    
    drawMemoryStatistics() {
        const area = this.layout.statsArea;
        const startX = area.x + 20;
        const startY = area.y + 40;
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '12px Inter';
        this.ctx.textAlign = 'left';
        
        this.ctx.fillText('Memory Statistics:', startX, startY);
        this.ctx.fillText('• Total Physical Memory: 4MB (1024 pages)', startX, startY + 20);
        this.ctx.fillText('• Page Size: 4KB', startX, startY + 35);
        this.ctx.fillText('• Virtual Address Space: 4GB per process', startX, startY + 50);
        this.ctx.fillText('• TLB Size: 16 entries', startX, startY + 65);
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
                    y: this.layout.processArea.y + 40 + (index * 50),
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
                        y: this.layout.virtualMemoryArea.y + 40 + (index * 40)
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
            
            this.animationQueue.push({
                type: 'execute_process_detailed',
                data: {
                    pid: process.pid,
                    name: process.name,
                    color: color,
                    x: this.layout.executionArea.x + 20,
                    y: this.layout.executionArea.y + 30 + (index * 30)
                }
            });
        });
    }
    
    setupAnimationLoop() {
        const animate = (timestamp) => {
            if (this.animationState.isPlaying && !this.animationState.isPaused) {
                if (timestamp - this.animationState.lastStepTime >= this.animationState.animationSpeed) {
                    this.nextStep();
                    this.animationState.lastStepTime = timestamp;
                }
            }
            
            if (this.animationState.isPlaying) {
                requestAnimationFrame(animate);
            }
        };
        
        this.animationLoop = animate;
    }
    
    nextStep() {
        console.log('nextStep called, queue length:', this.animationQueue.length);
        if (this.animationQueue.length > 0) {
            const animation = this.animationQueue.shift();
            console.log('Executing animation:', animation.type);
            this.executeAnimation(animation);
        } else {
            console.log('Animation queue empty, stopping animation');
            this.animationState.isPlaying = false;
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
        this.ctx.font = 'bold 11px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`PID: ${data.pid} - ${data.name}`, data.x + 5, data.y + 15);
        this.ctx.fillText(`Memory: ${data.memoryUsage} pages (${data.memoryUsage * 4}KB)`, data.x + 5, data.y + 30);
        
        this.drawMessage(`Created Process ${data.pid} with ${data.memoryUsage * 4}KB virtual memory`, data.x + 100, data.y - 5, this.colors.success);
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
        this.ctx.font = '8px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText('S', vmX + 5 + (stack * 1), vmY + 20);
        this.ctx.fillText('H', vmX + 5 + (stack * 2) + 2 + (heap * 1), vmY + 20);
        this.ctx.fillText('C', vmX + 5 + (stack * 2) + 2 + (heap * 2) + 2 + (code * 1), vmY + 20);
        this.ctx.fillText('D', vmX + 5 + (stack * 2) + 2 + (heap * 2) + 2 + (code * 2) + 2 + (dataSeg * 1), vmY + 20);
        
        this.drawMessage(`VM: ${data.pages} pages (Stack: ${stack}, Heap: ${heap}, Code: ${code}, Data: ${dataSeg})`, vmX + 90, vmY - 5, this.colors.success);
    }
    
    animatePhysicalMemoryAllocationDetailed(data) {
        const area = this.layout.physicalMemoryArea;
        const startX = area.x + 20;
        const startY = area.y + 40;
        const pageSize = 6;
        const pagesPerRow = 15;
        
        // Allocate pages in scattered pattern
        for (let i = 0; i < data.pages; i++) {
            const pageNum = Math.floor(Math.random() * 60);
            const row = Math.floor(pageNum / pagesPerRow);
            const col = pageNum % pagesPerRow;
            const x = startX + (col * (pageSize + 1));
            const y = startY + (row * (pageSize + 1));
            
            this.ctx.fillStyle = data.color;
            this.ctx.fillRect(x, y, pageSize, pageSize);
            this.ctx.strokeStyle = this.colors.border;
            this.ctx.lineWidth = 1;
            this.ctx.strokeRect(x, y, pageSize, pageSize);
        }
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '10px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`PM: ${data.pages} pages allocated (scattered)`, startX, startY - 5);
    }
    
    animateProcessExecutionDetailed(data) {
        const execX = data.x;
        const execY = data.y;
        
        this.ctx.strokeStyle = data.color;
        this.ctx.lineWidth = 3;
        this.ctx.beginPath();
        this.ctx.moveTo(execX, execY);
        this.ctx.lineTo(execX + 300, execY);
        this.ctx.stroke();
        
        const steps = ['Start', 'Memory Access', 'TLB Lookup', 'Page Walk', 'Physical Access'];
        steps.forEach((step, index) => {
            const stepX = execX + (index * 60);
            this.ctx.fillStyle = data.color;
            this.ctx.beginPath();
            this.ctx.arc(stepX, execY, 4, 0, 2 * Math.PI);
            this.ctx.fill();
            
            this.ctx.fillStyle = this.colors.text;
            this.ctx.font = '8px Inter';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(step, stepX, execY - 8);
        });
        
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '10px Inter';
        this.ctx.textAlign = 'left';
        this.ctx.fillText(`${data.name} executing...`, execX, execY - 20);
    }
    
    drawMessage(text, x, y, color) {
        this.ctx.fillStyle = color;
        this.ctx.font = 'bold 12px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(text, x, y);
    }
    
    play() {
        console.log('Animation play() called');
        console.log('Current animation state:', this.animationState);
        console.log('Animation queue length:', this.animationQueue.length);
        
        try {
            this.animationState.isPlaying = true;
            this.animationState.isPaused = false;
            this.animationState.lastStepTime = performance.now();
            console.log('Starting animation loop...');
            
            // Start the animation loop
            if (this.animationLoop) {
                requestAnimationFrame(this.animationLoop);
                console.log('Animation loop started successfully');
            } else {
                console.error('Animation loop not available');
            }
        } catch (error) {
            console.error('Error in play() method:', error);
        }
    }
    
    pause() {
        console.log('Animation pause() called');
        this.animationState.isPaused = true;
    }
    
    stop() {
        console.log('Animation stop() called');
        this.animationState.isPlaying = false;
        this.animationState.isPaused = false;
        this.animationState.currentStep = 0;
        this.initializeAnimation();
    }
    
    reset() {
        console.log('Animation reset() called');
        this.stop();
        this.initializeAnimation();
    }
    
    step() {
        console.log('Animation step() called');
        if (this.animationQueue.length > 0) {
            console.log('Executing next animation step...');
            this.nextStep();
        } else {
            console.log('No animation steps remaining');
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
            
            this.ctx.fillStyle = this.colors.text;
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'left';
            this.ctx.fillText('Canvas Test - Animation Ready!', 10, 80);
            
            console.log('Test pattern drawn successfully');
        } catch (error) {
            console.error('Error drawing test pattern:', error);
        }
    }
}
