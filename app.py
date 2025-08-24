from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import json
import sys
import os

# Add backend directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from backend.memory_simulator import MemorySimulator
from backend.instruction_parser import InstructionParser
from backend.process_manager import ProcessManager

app = Flask(__name__)
CORS(app)

# Global simulator instance
simulator = None

# Global process manager instance
process_manager = ProcessManager(physical_memory_size=1024)  # 1024 pages = 4MB physical memory

@app.route('/')
def index():
    """Main page route"""
    return render_template('index.html')

@app.route('/api/simulate', methods=['POST'])
def simulate():
    """API endpoint for memory simulation"""
    global simulator
    
    try:
        data = request.get_json()
        
        # Extract simulation parameters
        virtual_address = data.get('virtual_address', '0x1000')
        tlb_size = data.get('tlb_size', 16)
        replacement_policy = data.get('replacement_policy', 'LRU')
        enable_tlb = data.get('enable_tlb', True)
        enable_page_faults = data.get('enable_page_faults', True)
        
        # Initialize simulator only if it doesn't exist or parameters changed
        if (simulator is None or 
            simulator.tlb_size != tlb_size or 
            simulator.replacement_policy != replacement_policy or
            simulator.enable_tlb != enable_tlb or
            simulator.enable_page_faults != enable_page_faults):
            
            simulator = MemorySimulator(
                tlb_size=tlb_size,
                replacement_policy=replacement_policy,
                enable_tlb=enable_tlb,
                enable_page_faults=enable_page_faults
            )
        
        # Convert virtual address to integer
        if isinstance(virtual_address, str):
            if virtual_address.startswith('0x'):
                virtual_address = int(virtual_address, 16)
            else:
                virtual_address = int(virtual_address)
        
        # Run simulation
        result = simulator.simulate_address(virtual_address)
        
        return jsonify({
            'success': True,
            'result': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/simulate_trace', methods=['POST'])
def simulate_trace():
    """API endpoint for instruction trace simulation"""
    global simulator
    
    try:
        data = request.get_json()
        
        # Extract parameters
        instructions = data.get('instructions', [])
        tlb_size = data.get('tlb_size', 16)
        replacement_policy = data.get('replacement_policy', 'LRU')
        enable_tlb = data.get('enable_tlb', True)
        enable_page_faults = data.get('enable_page_faults', True)
        
        # Initialize simulator only if it doesn't exist or parameters changed
        if (simulator is None or 
            simulator.tlb_size != tlb_size or 
            simulator.replacement_policy != replacement_policy or
            simulator.enable_tlb != enable_tlb or
            simulator.enable_page_faults != enable_page_faults):
            
            simulator = MemorySimulator(
                tlb_size=tlb_size,
                replacement_policy=replacement_policy,
                enable_tlb=enable_tlb,
                enable_page_faults=enable_page_faults
            )
        
        # Parse and simulate instructions
        parser = InstructionParser()
        results = []
        
        for instruction in instructions:
            addresses = parser.extract_addresses(instruction)
            for addr in addresses:
                result = simulator.simulate_address(addr)
                results.append(result)
        
        # Calculate overall statistics
        total_accesses = len(results)
        tlb_hits = sum(1 for r in results if r['tlb_hit'])
        page_faults = sum(1 for r in results if r['page_fault'])
        
        overall_stats = {
            'total_accesses': total_accesses,
            'tlb_hits': tlb_hits,
            'tlb_misses': total_accesses - tlb_hits,
            'tlb_hit_rate': tlb_hits / total_accesses if total_accesses > 0 else 0,
            'page_faults': page_faults,
            'page_fault_rate': page_faults / total_accesses if total_accesses > 0 else 0
        }
        
        return jsonify({
            'success': True,
            'results': results,
            'overall_stats': overall_stats
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/processes/create', methods=['POST'])
def create_process():
    """API endpoint to create a new process"""
    global process_manager
    
    try:
        data = request.get_json()
        name = data.get('name', None)
        
        pid = process_manager.create_process(name)
        
        return jsonify({
            'success': True,
            'pid': pid,
            'message': f'Process {pid} created successfully'
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/processes/terminate', methods=['POST'])
def terminate_process():
    """API endpoint to terminate a process"""
    global process_manager
    
    try:
        data = request.get_json()
        pid = data.get('pid')
        
        if pid is None:
            return jsonify({
                'success': False,
                'error': 'Process ID is required'
            }), 400
        
        success = process_manager.terminate_process(pid)
        
        if success:
            return jsonify({
                'success': True,
                'message': f'Process {pid} terminated successfully'
            })
        else:
            return jsonify({
                'success': False,
                'error': f'Process {pid} not found'
            }), 404
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/processes/simulate', methods=['POST'])
def simulate_process_address():
    """API endpoint to simulate memory access for a specific process"""
    global process_manager
    
    try:
        data = request.get_json()
        pid = data.get('pid')
        virtual_address = data.get('virtual_address', '0x1000')
        
        if pid is None:
            return jsonify({
                'success': False,
                'error': 'Process ID is required'
            }), 400
        
        # Convert virtual address to integer
        if isinstance(virtual_address, str):
            if virtual_address.startswith('0x'):
                virtual_address = int(virtual_address, 16)
            else:
                virtual_address = int(virtual_address)
        
        # Run simulation for the specific process
        result = process_manager.simulate_address_access(pid, virtual_address)
        
        if 'error' in result:
            return jsonify({
                'success': False,
                'error': result['error']
            }), 404
        
        return jsonify({
            'success': True,
            'result': result
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/processes/state', methods=['GET'])
def get_processes_state():
    """API endpoint to get the state of all processes and physical memory"""
    global process_manager
    
    try:
        state = process_manager.get_all_processes_state()
        
        return jsonify({
            'success': True,
            'state': state
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/processes/<int:pid>/state', methods=['GET'])
def get_process_state(pid):
    """API endpoint to get the state of a specific process"""
    global process_manager
    
    try:
        state = process_manager.get_process_state(pid)
        
        if state is None:
            return jsonify({
                'success': False,
                'error': f'Process {pid} not found'
            }), 404
        
        return jsonify({
            'success': True,
            'state': state
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 400

@app.route('/api/reset', methods=['POST'])
def reset():
    """API endpoint to reset the simulator"""
    global simulator, process_manager
    simulator = None
    process_manager.reset()
    return jsonify({'success': True})

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
