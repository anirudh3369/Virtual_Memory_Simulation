/**
 * Simulator Utilities and Helper Functions
 * Additional functionality for the RISC-V Virtual Memory Simulator
 */

class SimulatorUtils {
    constructor() {
        this.sampleTraces = {
            basic: [
                "lw t0, 0(sp)",
                "sw t1, 4(sp)",
                "lw t2, 8(sp)",
                "sw t3, 12(sp)"
            ],
            array_access: [
                "lw t0, 0(a0)",
                "lw t1, 4(a0)",
                "lw t2, 8(a0)",
                "lw t3, 12(a0)",
                "sw t0, 0(a1)",
                "sw t1, 4(a1)",
                "sw t2, 8(a1)",
                "sw t3, 12(a1)"
            ],
            stack_operations: [
                "addi sp, sp, -16",
                "sw ra, 12(sp)",
                "sw s0, 8(sp)",
                "sw s1, 4(sp)",
                "sw s2, 0(sp)",
                "lw s2, 0(sp)",
                "lw s1, 4(sp)",
                "lw s0, 8(sp)",
                "lw ra, 12(sp)",
                "addi sp, sp, 16"
            ],
            cache_test: [
                "lw t0, 0x1000(sp)",
                "lw t1, 0x1000(sp)",
                "lw t2, 0x2000(sp)",
                "lw t3, 0x1000(sp)",
                "lw t4, 0x3000(sp)",
                "lw t5, 0x1000(sp)"
            ]
        };
    }
    
    /**
     * Generate a random virtual address within a specified range
     */
    generateRandomAddress(min = 0x1000, max = 0xFFFFF000) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
    
    /**
     * Generate a sequence of addresses with specific patterns
     */
    generateAddressPattern(pattern, count = 10) {
        const addresses = [];
        
        switch (pattern) {
            case 'sequential':
                for (let i = 0; i < count; i++) {
                    addresses.push(0x1000 + i * 0x1000);
                }
                break;
                
            case 'random':
                for (let i = 0; i < count; i++) {
                    addresses.push(this.generateRandomAddress());
                }
                break;
                
            case 'locality':
                // Generate addresses with temporal locality
                const baseAddresses = [0x1000, 0x2000, 0x3000, 0x4000];
                for (let i = 0; i < count; i++) {
                    const base = baseAddresses[i % baseAddresses.length];
                    addresses.push(base + (Math.floor(i / baseAddresses.length) * 0x100));
                }
                break;
                
            case 'strided':
                // Generate addresses with stride access pattern
                for (let i = 0; i < count; i++) {
                    addresses.push(0x1000 + i * 0x2000);
                }
                break;
        }
        
        return addresses;
    }
    
    /**
     * Convert address to different formats
     */
    formatAddress(address, format = 'hex') {
        switch (format) {
            case 'hex':
                return `0x${address.toString(16).toUpperCase()}`;
            case 'decimal':
                return address.toString();
            case 'binary':
                return `0b${address.toString(2)}`;
            case 'page_offset':
                const pageNumber = address >> 12;
                const offset = address & 0xFFF;
                return `Page: 0x${pageNumber.toString(16).toUpperCase()}, Offset: 0x${offset.toString(16).toUpperCase()}`;
            default:
                return address.toString();
        }
    }
    
    /**
     * Calculate page number and offset from virtual address
     */
    extractPageInfo(virtualAddress) {
        const pageNumber = virtualAddress >> 12;
        const offset = virtualAddress & 0xFFF;
        const vpn1 = (virtualAddress >> 22) & 0x3FF;
        const vpn0 = (virtualAddress >> 12) & 0x3FF;
        
        return {
            pageNumber,
            offset,
            vpn1,
            vpn0,
            formatted: {
                pageNumber: `0x${pageNumber.toString(16).toUpperCase()}`,
                offset: `0x${offset.toString(16).toUpperCase()}`,
                vpn1: `0x${vpn1.toString(16).toUpperCase()}`,
                vpn0: `0x${vpn0.toString(16).toUpperCase()}`
            }
        };
    }
    
    /**
     * Generate performance analysis report
     */
    generatePerformanceReport(simulationResults) {
        const report = {
            summary: {},
            details: {},
            recommendations: []
        };
        
        if (simulationResults.overall_statistics) {
            const stats = simulationResults.overall_statistics;
            
            report.summary = {
                totalInstructions: stats.total_instructions,
                totalTranslations: stats.total_translations,
                tlbHitRate: (stats.tlb_hit_rate * 100).toFixed(2) + '%',
                pageFaultRate: (stats.page_fault_rate * 100).toFixed(2) + '%',
                efficiency: this.calculateEfficiency(stats)
            };
            
            // Generate recommendations
            if (stats.tlb_hit_rate < 0.5) {
                report.recommendations.push({
                    type: 'warning',
                    message: 'Low TLB hit rate detected. Consider increasing TLB size or improving locality.',
                    impact: 'high'
                });
            }
            
            if (stats.page_fault_rate > 0.1) {
                report.recommendations.push({
                    type: 'error',
                    message: 'High page fault rate detected. Check memory allocation patterns.',
                    impact: 'critical'
                });
            }
            
            if (stats.tlb_hit_rate > 0.9) {
                report.recommendations.push({
                    type: 'success',
                    message: 'Excellent TLB performance. Current configuration is optimal.',
                    impact: 'low'
                });
            }
        }
        
        return report;
    }
    
    /**
     * Calculate efficiency score based on performance metrics
     */
    calculateEfficiency(stats) {
        const tlbEfficiency = stats.tlb_hit_rate;
        const pageFaultPenalty = 1 - stats.page_fault_rate;
        const overallEfficiency = (tlbEfficiency + pageFaultPenalty) / 2;
        
        return {
            score: (overallEfficiency * 100).toFixed(1) + '%',
            tlbEfficiency: (tlbEfficiency * 100).toFixed(1) + '%',
            pageFaultEfficiency: (pageFaultPenalty * 100).toFixed(1) + '%'
        };
    }
    
    /**
     * Create a comparison chart data for different configurations
     */
    createComparisonData(configurations, results) {
        const chartData = {
            labels: [],
            datasets: [
                {
                    label: 'TLB Hit Rate (%)',
                    data: [],
                    backgroundColor: 'rgba(102, 126, 234, 0.8)',
                    borderColor: 'rgba(102, 126, 234, 1)',
                    borderWidth: 2
                },
                {
                    label: 'Page Fault Rate (%)',
                    data: [],
                    backgroundColor: 'rgba(245, 101, 101, 0.8)',
                    borderColor: 'rgba(245, 101, 101, 1)',
                    borderWidth: 2
                }
            ]
        };
        
        configurations.forEach((config, index) => {
            const result = results[index];
            if (result && result.overall_statistics) {
                chartData.labels.push(`Config ${index + 1}`);
                chartData.datasets[0].data.push(result.overall_statistics.tlb_hit_rate * 100);
                chartData.datasets[1].data.push(result.overall_statistics.page_fault_rate * 100);
            }
        });
        
        return chartData;
    }
    
    /**
     * Export simulation results to different formats
     */
    exportResults(results, format = 'json') {
        switch (format) {
            case 'json':
                return JSON.stringify(results, null, 2);
                
            case 'csv':
                return this.convertToCSV(results);
                
            case 'html':
                return this.convertToHTML(results);
                
            default:
                return JSON.stringify(results);
        }
    }
    
    /**
     * Convert results to CSV format
     */
    convertToCSV(results) {
        if (results.overall_statistics) {
            const stats = results.overall_statistics;
            const headers = ['Metric', 'Value'];
            const rows = [
                ['Total Instructions', stats.total_instructions],
                ['Total Translations', stats.total_translations],
                ['TLB Hits', stats.tlb_hits],
                ['TLB Misses', stats.tlb_misses],
                ['TLB Hit Rate', (stats.tlb_hit_rate * 100).toFixed(2) + '%'],
                ['Page Faults', stats.page_faults],
                ['Page Fault Rate', (stats.page_fault_rate * 100).toFixed(2) + '%']
            ];
            
            return [headers, ...rows]
                .map(row => row.map(cell => `"${cell}"`).join(','))
                .join('\n');
        }
        return '';
    }
    
    /**
     * Convert results to HTML format
     */
    convertToHTML(results) {
        if (results.overall_statistics) {
            const stats = results.overall_statistics;
            return `
                <html>
                <head>
                    <title>Simulation Results</title>
                    <style>
                        body { font-family: Arial, sans-serif; margin: 20px; }
                        table { border-collapse: collapse; width: 100%; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; }
                    </style>
                </head>
                <body>
                    <h1>RISC-V Virtual Memory Simulation Results</h1>
                    <table>
                        <tr><th>Metric</th><th>Value</th></tr>
                        <tr><td>Total Instructions</td><td>${stats.total_instructions}</td></tr>
                        <tr><td>Total Translations</td><td>${stats.total_translations}</td></tr>
                        <tr><td>TLB Hits</td><td>${stats.tlb_hits}</td></tr>
                        <tr><td>TLB Misses</td><td>${stats.tlb_misses}</td></tr>
                        <tr><td>TLB Hit Rate</td><td>${(stats.tlb_hit_rate * 100).toFixed(2)}%</td></tr>
                        <tr><td>Page Faults</td><td>${stats.page_faults}</td></tr>
                        <tr><td>Page Fault Rate</td><td>${(stats.page_fault_rate * 100).toFixed(2)}%</td></tr>
                    </table>
                </body>
                </html>
            `;
        }
        return '';
    }
    
    /**
     * Validate virtual address input
     */
    validateVirtualAddress(address) {
        const errors = [];
        
        if (!address) {
            errors.push('Virtual address is required');
            return { valid: false, errors };
        }
        
        let numericAddress;
        
        // Try to parse as hex
        if (typeof address === 'string') {
            if (address.startsWith('0x')) {
                numericAddress = parseInt(address, 16);
            } else {
                numericAddress = parseInt(address, 10);
            }
        } else {
            numericAddress = address;
        }
        
        if (isNaN(numericAddress)) {
            errors.push('Invalid address format');
        }
        
        if (numericAddress < 0) {
            errors.push('Address must be positive');
        }
        
        if (numericAddress > 0xFFFFFFFF) {
            errors.push('Address exceeds 32-bit range');
        }
        
        return {
            valid: errors.length === 0,
            errors,
            address: numericAddress
        };
    }
    
    /**
     * Get sample trace by name
     */
    getSampleTrace(name) {
        return this.sampleTraces[name] || this.sampleTraces.basic;
    }
    
    /**
     * Get all available sample traces
     */
    getAvailableTraces() {
        return Object.keys(this.sampleTraces);
    }
}

// Create global instance
window.simulatorUtils = new SimulatorUtils();

// Add utility functions to global scope for easy access
window.formatAddress = (address, format) => window.simulatorUtils.formatAddress(address, format);
window.extractPageInfo = (address) => window.simulatorUtils.extractPageInfo(address);
window.generateRandomAddress = (min, max) => window.simulatorUtils.generateRandomAddress(min, max);
window.validateVirtualAddress = (address) => window.simulatorUtils.validateVirtualAddress(address);
