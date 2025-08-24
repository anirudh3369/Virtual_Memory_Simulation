#!/usr/bin/env python3
"""
Test script for multi-process virtual memory simulation
"""

import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from backend.process_manager import ProcessManager

def test_process_creation():
    print("Testing process creation...")
    pm = ProcessManager(physical_memory_size=100)
    
    # Create processes
    pid1 = pm.create_process("Test Process 1")
    pid2 = pm.create_process("Test Process 2")
    pid3 = pm.create_process("Test Process 3")
    
    print(f"Created processes: {pid1}, {pid2}, {pid3}")
    
    # Check process state
    state = pm.get_all_processes_state()
    print(f"Total processes: {state['total_processes']}")
    
    for pid, process_data in state['processes'].items():
        process = process_data['process']
        print(f"Process {pid}: {process['name']}")
    
    return pm

def test_memory_access():
    print("\nTesting memory access...")
    pm = ProcessManager(physical_memory_size=100)
    
    # Create a process
    pid = pm.create_process("Memory Test Process")
    print(f"Created process: {pid}")
    
    # Simulate memory accesses
    addresses = [0x1000, 0x2000, 0x3000, 0x1000, 0x4000]
    
    for addr in addresses:
        result = pm.simulate_address_access(pid, addr)
        print(f"Access 0x{addr:04X}: TLB Hit={result['tlb_hit']}, Page Fault={result['page_fault']}")
    
    # Check process state
    process_state = pm.get_process_state(pid)
    print(f"Process memory usage: {process_state['process']['memory_usage']} pages")
    print(f"TLB hit rate: {process_state['performance_metrics']['tlb_hit_rate']*100:.1f}%")

def test_physical_memory():
    print("\nTesting physical memory management...")
    pm = ProcessManager(physical_memory_size=50)
    
    # Create multiple processes
    pids = []
    for i in range(3):
        pid = pm.create_process(f"Process {i+1}")
        pids.append(pid)
    
    # Simulate memory accesses for each process
    for i, pid in enumerate(pids):
        base_addr = 0x1000 + (i * 0x1000)
        for j in range(5):
            addr = base_addr + (j * 0x100)
            pm.simulate_address_access(pid, addr)
    
    # Check physical memory state
    state = pm.get_all_processes_state()
    phys_mem = state['physical_memory']
    stats = phys_mem['statistics']
    
    print(f"Physical memory statistics:")
    print(f"  Total pages: {stats['total_pages']}")
    print(f"  Allocated: {stats['allocated_pages']}")
    print(f"  Free: {stats['free_pages']}")
    print(f"  Shared: {stats['shared_pages']}")
    print(f"  Utilization: {stats['utilization']*100:.1f}%")

def test_process_termination():
    print("\nTesting process termination...")
    pm = ProcessManager(physical_memory_size=100)
    
    # Create processes
    pid1 = pm.create_process("Process 1")
    pid2 = pm.create_process("Process 2")
    
    print(f"Created processes: {pid1}, {pid2}")
    
    # Simulate some memory accesses
    pm.simulate_address_access(pid1, 0x1000)
    pm.simulate_address_access(pid2, 0x2000)
    
    # Check initial state
    state = pm.get_all_processes_state()
    print(f"Initial processes: {state['total_processes']}")
    
    # Terminate a process
    success = pm.terminate_process(pid1)
    print(f"Terminated process {pid1}: {success}")
    
    # Check final state
    state = pm.get_all_processes_state()
    print(f"Remaining processes: {state['total_processes']}")

def main():
    print("Multi-Process Virtual Memory Simulator Tests")
    print("=" * 50)
    
    try:
        test_process_creation()
        test_memory_access()
        test_physical_memory()
        test_process_termination()
        
        print("\nAll tests completed successfully!")
        
    except Exception as e:
        print(f"Test failed: {e}")
        import traceback
        traceback.print_exc()
        return 1
    
    return 0

if __name__ == "__main__":
    sys.exit(main())
