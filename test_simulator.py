#!/usr/bin/env python3
"""
Test script for RISC-V Virtual Memory Simulator
"""

import sys
import os

# Add backend directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'backend'))

from backend.memory_simulator import MemorySimulator

def test_single_address():
    """Test single address simulation"""
    print("Testing single address simulation...")
    
    simulator = MemorySimulator(tlb_size=4, replacement_policy='LRU')
    
    # Test virtual address translation
    virtual_address = 0x1000
    result = simulator.simulate_address(virtual_address)
    
    print(f"Virtual Address: 0x{virtual_address:X}")
    print(f"TLB Hit: {result['tlb_hit']}")
    print(f"Page Fault: {result['page_fault']}")
    print(f"Translation Successful: {result['translation_successful']}")
    
    if result['translation_successful']:
        print(f"Physical Address: 0x{result['physical_address']:X}")
    
    print("Single address test completed.\n")

def test_instruction_trace():
    """Test instruction trace simulation"""
    print("Testing instruction trace simulation...")
    
    simulator = MemorySimulator(tlb_size=8, replacement_policy='LRU')
    
    # Sample instruction trace
    instructions = [
        "lw t0, 0(sp)",
        "sw t1, 4(sp)",
        "lw t2, 8(sp)",
        "sw t3, 12(sp)"
    ]
    
    result = simulator.simulate_instruction_trace(instructions)
    
    print(f"Total Instructions: {result['overall_statistics']['total_instructions']}")
    print(f"Total Translations: {result['overall_statistics']['total_translations']}")
    print(f"TLB Hit Rate: {result['overall_statistics']['tlb_hit_rate']:.2%}")
    print(f"Page Fault Rate: {result['overall_statistics']['page_fault_rate']:.2%}")
    
    print("Instruction trace test completed.\n")

def test_tlb_behavior():
    """Test TLB behavior with different replacement policies"""
    print("Testing TLB behavior...")
    
    # Test LRU policy
    lru_simulator = MemorySimulator(tlb_size=2, replacement_policy='LRU')
    
    # Access same address multiple times
    for i in range(5):
        result = lru_simulator.simulate_address(0x1000)
        print(f"Access {i+1}: TLB Hit = {result['tlb_hit']}")
    
    # Test FIFO policy
    fifo_simulator = MemorySimulator(tlb_size=2, replacement_policy='FIFO')
    
    for i in range(5):
        result = fifo_simulator.simulate_address(0x1000)
        print(f"Access {i+1}: TLB Hit = {result['tlb_hit']}")
    
    print("TLB behavior test completed.\n")

def main():
    """Run all tests"""
    print("RISC-V Virtual Memory Simulator Tests")
    print("=" * 40)
    
    try:
        test_single_address()
        test_instruction_trace()
        test_tlb_behavior()
        
        print("All tests completed successfully!")
        
    except Exception as e:
        print(f"Test failed with error: {e}")
        import traceback
        traceback.print_exc()
        return 1
    
    return 0

if __name__ == "__main__":
    sys.exit(main())
