/**
 * Memory Animation Controller
 * Provides visual animations for virtual memory operations
 */

class MemoryAnimationController {
    constructor(canvas, simulationData) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.simulationData = simulationData;
        
        this.animationState = {
            currentStep: 0,
            isPlaying: false,
            isPaused: false,
            animationSpeed: 1000, // milliseconds per step
            lastStepTime: 0
        };
        
        this.components = {
            tlb: { x: 50, y: 50, width: 200, height: 150 },
            pageTable: { x: 300, y: 50, width: 200, height: 150 },
            memory: { x: 550, y: 50, width: 200, height: 150 },
            cpu: { x: 50, y: 250, width: 150, height: 100 },
            dataPath: { x: 250, y: 300, width: 300, height: 2 }
        };
        
        this.colors = {
            background: '#f8fafc',
            border: '#e2e8f0',
            text: '#2d3748',
            tlb: '#667eea',
            pageTable: '#764ba2',
            memory: '#48bb78',
            cpu: '#ed8936',
            highlight: '#f56565',
            success: '#48bb78',
            warning: '#ed8936',
            error: '#f56565'
        };
        
        this.animationQueue = [];
        this.currentAnimation = null;
        
        this.initializeAnimation();
        this.setupAnimationLoop();
    }
    
    initializeAnimation() {
        this.clearCanvas();
        this.drawStaticComponents();
        this.prepareAnimationSequence();
    }
    
    clearCanvas() {
        this.ctx.fillStyle = this.colors.background;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    
    drawStaticComponents() {
        // Draw TLB
        this.drawComponent('TLB', this.components.tlb, this.colors.tlb);
        
        // Draw Page Table
        this.drawComponent('Page Table', this.components.pageTable, this.colors.pageTable);
        
        // Draw Physical Memory
        this.drawComponent('Physical Memory', this.components.memory, this.colors.memory);
        
        // Draw CPU
        this.drawComponent('CPU', this.components.cpu, this.colors.cpu);
        
        // Draw data path
        this.drawDataPath();
        
        // Draw labels
        this.drawLabels();
    }
    
    drawComponent(label, bounds, color) {
        // Draw component background
        this.ctx.fillStyle = color;
        this.ctx.fillRect(bounds.x, bounds.y, bounds.width, bounds.height);
        
        // Draw component border
        this.ctx.strokeStyle = this.colors.border;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
        
        // Draw component label
        this.ctx.fillStyle = 'white';
        this.ctx.font = 'bold 14px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(label, bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    }
    
    drawDataPath() {
        this.ctx.strokeStyle = '#4a5568';
        this.ctx.lineWidth = 4;
        this.ctx.setLineDash([8, 8]);
        
        // CPU to TLB - straight vertical line
        this.ctx.beginPath();
        this.ctx.moveTo(this.components.cpu.x + this.components.cpu.width / 2, this.components.cpu.y);
        this.ctx.lineTo(this.components.tlb.x + this.components.tlb.width / 2, this.components.tlb.y + this.components.tlb.height);
        this.ctx.stroke();
        
        // TLB to Page Table
        this.ctx.beginPath();
        this.ctx.moveTo(this.components.tlb.x + this.components.tlb.width, this.components.tlb.y + this.components.tlb.height / 2);
        this.ctx.lineTo(this.components.pageTable.x, this.components.pageTable.y + this.components.pageTable.height / 2);
        this.ctx.stroke();
        
        // Page Table to Memory
        this.ctx.beginPath();
        this.ctx.moveTo(this.components.pageTable.x + this.components.pageTable.width, this.components.pageTable.y + this.components.pageTable.height / 2);
        this.ctx.lineTo(this.components.memory.x, this.components.memory.y + this.components.memory.height / 2);
        this.ctx.stroke();
        
        // Reset line style
        this.ctx.setLineDash([]);
    }
    
    drawLabels() {
        this.ctx.fillStyle = this.colors.text;
        this.ctx.font = '12px Inter';
        this.ctx.textAlign = 'left';
        
        // Virtual Address label
        this.ctx.fillText('Virtual Address', this.components.cpu.x + 10, this.components.cpu.y - 10);
        
        // Physical Address label
        this.ctx.fillText('Physical Address', this.components.memory.x + 10, this.components.memory.y - 10);
    }
    
    prepareAnimationSequence() {
        this.animationQueue = [];
        
        if (this.simulationData.overall_statistics) {
            // Instruction trace animation
            this.prepareTraceAnimation();
        } else {
            // Single address animation
            this.prepareSingleAddressAnimation();
        }
    }
    
    prepareSingleAddressAnimation() {
        const data = this.simulationData;
        
        // Step 1: CPU sends virtual address
        this.animationQueue.push({
            type: 'send_address',
            data: {
                virtualAddress: data.virtual_address,
                from: this.components.cpu,
                to: this.components.tlb
            },
            duration: 1000
        });
        
        if (data.tlb_hit) {
            // Step 2: TLB hit
            this.animationQueue.push({
                type: 'tlb_hit',
                data: {
                    virtualPage: data.virtual_page,
                    physicalPage: data.physical_address >> 12
                },
                duration: 800
            });
            
            // Step 3: Return physical address
            this.animationQueue.push({
                type: 'return_address',
                data: {
                    physicalAddress: data.physical_address,
                    from: this.components.tlb,
                    to: this.components.cpu
                },
                duration: 1000
            });
        } else {
            // Step 2: TLB miss
            this.animationQueue.push({
                type: 'tlb_miss',
                data: {
                    virtualPage: data.virtual_page
                },
                duration: 800
            });
            
            // Step 3: Page table walk
            this.animationQueue.push({
                type: 'page_table_walk',
                data: {
                    walkTrace: data.page_table_walk
                },
                duration: 1500
            });
            
            if (data.page_fault) {
                // Step 4: Page fault
                this.animationQueue.push({
                    type: 'page_fault',
                    data: {
                        virtualAddress: data.virtual_address
                    },
                    duration: 1000
                });
            }
            
            // Step 5: Return physical address
            this.animationQueue.push({
                type: 'return_address',
                data: {
                    physicalAddress: data.physical_address,
                    from: this.components.pageTable,
                    to: this.components.cpu
                },
                duration: 1000
            });
        }
    }
    
    prepareTraceAnimation() {
        const data = this.simulationData;
        
        data.instructions.forEach((instruction, index) => {
            // Add instruction label
            this.animationQueue.push({
                type: 'instruction_label',
                data: {
                    instruction: instruction.instruction,
                    index: index
                },
                duration: 500
            });
            
            instruction.translations.forEach((translation, tIndex) => {
                // Add translation animation for each address
                this.animationQueue.push({
                    type: 'translation_step',
                    data: {
                        translation: translation,
                        instructionIndex: index,
                        translationIndex: tIndex
                    },
                    duration: 800
                });
            });
        });
    }
    
    setupAnimationLoop() {
        const animate = (timestamp) => {
            if (this.animationState.isPlaying && !this.animationState.isPaused) {
                if (timestamp - this.animationState.lastStepTime > this.animationState.animationSpeed) {
                    this.nextStep();
                    this.animationState.lastStepTime = timestamp;
                }
            }
            
            this.animationId = requestAnimationFrame(animate);
        };
        
        this.animationId = requestAnimationFrame(animate);
    }
    
    nextStep() {
        if (this.animationState.currentStep < this.animationQueue.length) {
            const animation = this.animationQueue[this.animationState.currentStep];
            this.executeAnimation(animation);
            this.animationState.currentStep++;
        } else {
            this.stop();
        }
    }
    
    executeAnimation(animation) {
        this.clearCanvas();
        this.drawStaticComponents();
        
        switch (animation.type) {
            case 'send_address':
                this.animateSendAddress(animation.data);
                break;
            case 'tlb_hit':
                this.animateTLBHit(animation.data);
                break;
            case 'tlb_miss':
                this.animateTLBMiss(animation.data);
                break;
            case 'page_table_walk':
                this.animatePageTableWalk(animation.data);
                break;
            case 'page_fault':
                this.animatePageFault(animation.data);
                break;
            case 'return_address':
                this.animateReturnAddress(animation.data);
                break;
            case 'instruction_label':
                this.animateInstructionLabel(animation.data);
                break;
            case 'translation_step':
                this.animateTranslationStep(animation.data);
                break;
        }
    }
    
    animateSendAddress(data) {
        // Highlight CPU
        this.highlightComponent(this.components.cpu, this.colors.highlight);
        
        // Draw virtual address moving from CPU to TLB
        this.drawMovingData(
            `VA: 0x${data.virtualAddress.toString(16).toUpperCase()}`,
            data.from,
            data.to,
            this.colors.highlight
        );
    }
    
    animateTLBHit(data) {
        // Highlight TLB
        this.highlightComponent(this.components.tlb, this.colors.success);
        
        // Show TLB hit message
        this.drawMessage(
            `TLB Hit! VPN: 0x${data.virtualPage.toString(16).toUpperCase()}`,
            this.components.tlb.x + this.components.tlb.width / 2,
            this.components.tlb.y - 20,
            this.colors.success
        );
    }
    
    animateTLBMiss(data) {
        // Highlight TLB with warning color
        this.highlightComponent(this.components.tlb, this.colors.warning);
        
        // Show TLB miss message
        this.drawMessage(
            `TLB Miss! VPN: 0x${data.virtualPage.toString(16).toUpperCase()}`,
            this.components.tlb.x + this.components.tlb.width / 2,
            this.components.tlb.y - 20,
            this.colors.warning
        );
    }
    
    animatePageTableWalk(data) {
        // Highlight page table
        this.highlightComponent(this.components.pageTable, this.colors.highlight);
        
        // Show page table walk steps
        if (data.walkTrace && data.walkTrace.length > 0) {
            const lastStep = data.walkTrace[data.walkTrace.length - 1];
            this.drawMessage(
                `Page Table Walk: ${lastStep.step}`,
                this.components.pageTable.x + this.components.pageTable.width / 2,
                this.components.pageTable.y - 20,
                this.colors.highlight
            );
        }
    }
    
    animatePageFault(data) {
        // Highlight memory with error color
        this.highlightComponent(this.components.memory, this.colors.error);
        
        // Show page fault message
        this.drawMessage(
            `Page Fault! VA: 0x${data.virtualAddress.toString(16).toUpperCase()}`,
            this.components.memory.x + this.components.memory.width / 2,
            this.components.memory.y - 20,
            this.colors.error
        );
    }
    
    animateReturnAddress(data) {
        // Highlight destination component
        this.highlightComponent(data.to, this.colors.success);
        
        // Draw physical address moving back
        this.drawMovingData(
            `PA: 0x${data.physicalAddress.toString(16).toUpperCase()}`,
            data.from,
            data.to,
            this.colors.success
        );
    }
    
    animateInstructionLabel(data) {
        // Draw instruction label at top
        this.drawMessage(
            `Instruction ${data.index + 1}: ${data.instruction}`,
            this.canvas.width / 2,
            20,
            this.colors.text
        );
    }
    
    animateTranslationStep(data) {
        const translation = data.translation;
        
        if (translation.tlb_hit) {
            this.highlightComponent(this.components.tlb, this.colors.success);
            this.drawMessage(
                `TLB Hit - Translation ${data.translationIndex + 1}`,
                this.components.tlb.x + this.components.tlb.width / 2,
                this.components.tlb.y - 20,
                this.colors.success
            );
        } else {
            this.highlightComponent(this.components.tlb, this.colors.warning);
            this.drawMessage(
                `TLB Miss - Translation ${data.translationIndex + 1}`,
                this.components.tlb.x + this.components.tlb.width / 2,
                this.components.tlb.y - 20,
                this.colors.warning
            );
        }
    }
    
    highlightComponent(bounds, color) {
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(bounds.x - 2, bounds.y - 2, bounds.width + 4, bounds.height + 4);
    }
    
    drawMovingData(text, from, to, color) {
        // Calculate path
        const startX = from.x + from.width / 2;
        const startY = from.y + from.height / 2;
        const endX = to.x + to.width / 2;
        const endY = to.y + to.height / 2;
        
        // Draw moving data packet
        this.ctx.fillStyle = color;
        this.ctx.fillRect(startX - 30, startY - 10, 60, 20);
        
        // Draw text
        this.ctx.fillStyle = 'white';
        this.ctx.font = '10px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(text, startX, startY + 4);
        
        // Draw arrow
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(startX + 30, startY);
        this.ctx.lineTo(endX - 30, endY);
        this.ctx.stroke();
        
        // Draw arrowhead
        this.drawArrowhead(endX - 30, endY, endX, endY, color);
    }
    
    drawArrowhead(x1, y1, x2, y2, color) {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const length = 10;
        
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        this.ctx.moveTo(x2, y2);
        this.ctx.lineTo(x2 - length * Math.cos(angle - Math.PI / 6), y2 - length * Math.sin(angle - Math.PI / 6));
        this.ctx.moveTo(x2, y2);
        this.ctx.lineTo(x2 - length * Math.cos(angle + Math.PI / 6), y2 - length * Math.sin(angle + Math.PI / 6));
        this.ctx.stroke();
    }
    
    drawMessage(text, x, y, color) {
        // Draw background
        const textMetrics = this.ctx.measureText(text);
        const padding = 8;
        const width = textMetrics.width + padding * 2;
        const height = 20;
        
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - width / 2, y - height / 2, width, height);
        
        // Draw text
        this.ctx.fillStyle = 'white';
        this.ctx.font = '12px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(text, x, y + 4);
    }
    
    play() {
        this.animationState.isPlaying = true;
        this.animationState.isPaused = false;
    }
    
    pause() {
        this.animationState.isPaused = true;
    }
    
    stop() {
        this.animationState.isPlaying = false;
        this.animationState.isPaused = false;
        this.animationState.currentStep = 0;
    }
    
    reset() {
        this.stop();
        this.clearCanvas();
        this.drawStaticComponents();
    }
    
    step() {
        if (this.animationState.currentStep < this.animationQueue.length) {
            const animation = this.animationQueue[this.animationState.currentStep];
            this.executeAnimation(animation);
            this.animationState.currentStep++;
        }
    }
    
    destroy() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }
    }
}
