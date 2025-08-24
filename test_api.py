#!/usr/bin/env python3
"""
Test script for multi-process API endpoints
"""

import requests
import json
import time

def test_multi_process_api():
    base_url = "http://localhost:5000"
    
    print("Testing Multi-Process API Endpoints")
    print("=" * 40)
    
    # Test 1: Create processes
    print("\n1. Creating processes...")
    processes = []
    
    for i in range(3):
        response = requests.post(
            f"{base_url}/api/processes/create",
            json={"name": f"Test Process {i+1}"}
        )
        result = response.json()
        
        if result.get('success'):
            pid = result['pid']
            processes.append(pid)
            print(f"   Created Process {pid}: {result['message']}")
        else:
            print(f"   Failed to create process: {result.get('error')}")
    
    if not processes:
        print("   No processes created, exiting...")
        return
    
    # Test 2: Get all processes state
    print("\n2. Getting processes state...")
    response = requests.get(f"{base_url}/api/processes/state")
    result = response.json()
    
    if result.get('success'):
        state = result['state']
        print(f"   Total processes: {state['total_processes']}")
        print(f"   Physical memory pages: {state['physical_memory']['statistics']['total_pages']}")
    else:
        print(f"   Failed to get state: {result.get('error')}")
    
    # Test 3: Simulate memory access for each process
    print("\n3. Simulating memory access...")
    addresses = ["0x1000", "0x2000", "0x3000"]
    
    for i, pid in enumerate(processes):
        print(f"\n   Process {pid}:")
        for addr in addresses:
            response = requests.post(
                f"{base_url}/api/processes/simulate",
                json={
                    "pid": pid,
                    "virtual_address": addr
                }
            )
            result = response.json()
            
            if result.get('success'):
                sim_result = result['result']
                print(f"     Address {addr}: TLB Hit={sim_result['tlb_hit']}, "
                      f"Page Fault={sim_result['page_fault']}, "
                      f"Memory Usage={sim_result.get('process_memory_usage', 0)} pages")
            else:
                print(f"     Failed to simulate {addr}: {result.get('error')}")
    
    # Test 4: Get individual process state
    print("\n4. Getting individual process states...")
    for pid in processes:
        response = requests.get(f"{base_url}/api/processes/{pid}/state")
        result = response.json()
        
        if result.get('success'):
            process_state = result['state']
            process = process_state['process']
            metrics = process_state['performance_metrics']
            print(f"   Process {pid}: {process['name']}")
            print(f"     Memory Usage: {process['memory_usage']} pages")
            print(f"     TLB Hit Rate: {metrics['tlb_hit_rate']:.1f}%")
            print(f"     Page Fault Rate: {metrics['page_fault_rate']:.1f}%")
        else:
            print(f"   Failed to get process {pid} state: {result.get('error')}")
    
    # Test 5: Terminate a process
    if processes:
        print(f"\n5. Terminating process {processes[0]}...")
        response = requests.post(
            f"{base_url}/api/processes/terminate",
            json={"pid": processes[0]}
        )
        result = response.json()
        
        if result.get('success'):
            print(f"   {result['message']}")
        else:
            print(f"   Failed to terminate process: {result.get('error')}")
    
    # Test 6: Get final state
    print("\n6. Getting final state...")
    response = requests.get(f"{base_url}/api/processes/state")
    result = response.json()
    
    if result.get('success'):
        state = result['state']
        print(f"   Remaining processes: {state['total_processes']}")
        print(f"   Physical memory utilization: {state['physical_memory']['statistics']['utilization']*100:.1f}%")
    else:
        print(f"   Failed to get final state: {result.get('error')}")
    
    print("\nAPI testing completed!")

if __name__ == "__main__":
    try:
        test_multi_process_api()
    except requests.exceptions.ConnectionError:
        print("Error: Could not connect to the Flask server.")
        print("Make sure the server is running on http://localhost:5000")
    except Exception as e:
        print(f"Error during testing: {e}")
