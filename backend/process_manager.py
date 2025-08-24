"""
Process Manager for RISC-V Virtual Memory Simulator

This module manages multiple processes and their virtual memory spaces,
showing how physical memory is shared among processes.
"""

from typing import Dict, List, Optional, Tuple, Set
from dataclasses import dataclass
from enum import Enum
import time

class MemoryState(Enum):
    FREE = "free"
    ALLOCATED = "allocated"
    SHARED = "shared"

@dataclass
class PhysicalPage:
    """Represents a physical page in memory"""
    address: int
    state: MemoryState
    owner_processes: Set[int]  # Process IDs that have this page mapped
    allocation_time: float
    last_access_time: float
    access_count: int = 0
    
    def to_dict(self) -> Dict:
        return {
            'address': self.address,
            'state': self.state.value,
            'owner_processes': list(self.owner_processes),
            'allocation_time': self.allocation_time,
            'last_access_time': self.last_access_time,
            'access_count': self.access_count
        }

class Process:
    """Represents a process with its own virtual address space"""
    
    def __init__(self, pid: int, name: str = None):
        self.pid = pid
        self.name = name or f"Process-{pid}"
        self.virtual_pages: Dict[int, int] = {}  # VPN -> PPN mapping
        self.page_table = None  # Will be set by ProcessManager
        self.tlb = None  # Will be set by ProcessManager
        self.memory_usage = 0  # Total pages allocated
        self.created_time = time.time()
        self.last_access_time = time.time()
        
    def to_dict(self) -> Dict:
        return {
            'pid': self.pid,
            'name': self.name,
            'virtual_pages': self.virtual_pages,
            'memory_usage': self.memory_usage,
            'created_time': self.created_time,
            'last_access_time': self.last_access_time
        }

class PhysicalMemory:
    """Manages physical memory allocation and sharing"""
    
    def __init__(self, total_pages: int = 1024):
        self.total_pages = total_pages
        self.pages: Dict[int, PhysicalPage] = {}
        self.free_pages: Set[int] = set()
        self.allocated_pages: Set[int] = set()
        
        # Initialize physical memory
        for i in range(total_pages):
            page_addr = 0x2000 + (i * 0x1000)  # Start at 8KB, each page 4KB
            self.pages[page_addr] = PhysicalPage(
                address=page_addr,
                state=MemoryState.FREE,
                owner_processes=set(),
                allocation_time=0,
                last_access_time=time.time()
            )
            self.free_pages.add(page_addr)
    
    def allocate_page(self, process_id: int) -> Optional[int]:
        """Allocate a physical page to a process"""
        if not self.free_pages:
            return None  # No free pages available
        
        page_addr = self.free_pages.pop()
        page = self.pages[page_addr]
        page.state = MemoryState.ALLOCATED
        page.owner_processes.add(process_id)
        page.allocation_time = time.time()
        page.last_access_time = time.time()
        
        self.allocated_pages.add(page_addr)
        return page_addr
    
    def share_page(self, page_addr: int, process_id: int) -> bool:
        """Share an existing page with another process"""
        if page_addr not in self.pages:
            return False
        
        page = self.pages[page_addr]
        if page.state == MemoryState.FREE:
            return False
        
        page.owner_processes.add(process_id)
        if len(page.owner_processes) > 1:
            page.state = MemoryState.SHARED
        
        return True
    
    def deallocate_page(self, page_addr: int, process_id: int) -> bool:
        """Deallocate a page from a process"""
        if page_addr not in self.pages:
            return False
        
        page = self.pages[page_addr]
        if process_id not in page.owner_processes:
            return False
        
        page.owner_processes.remove(process_id)
        
        if not page.owner_processes:
            # No more owners, mark as free
            page.state = MemoryState.FREE
            page.allocation_time = 0
            self.free_pages.add(page_addr)
            self.allocated_pages.discard(page_addr)
        elif len(page.owner_processes) == 1:
            # Only one owner left, mark as allocated
            page.state = MemoryState.ALLOCATED
        
        return True
    
    def access_page(self, page_addr: int, process_id: int) -> bool:
        """Record a page access"""
        if page_addr not in self.pages:
            return False
        
        page = self.pages[page_addr]
        if process_id not in page.owner_processes:
            return False
        
        page.last_access_time = time.time()
        page.access_count += 1
        return True
    
    def get_statistics(self) -> Dict:
        """Get physical memory statistics"""
        total_allocated = len(self.allocated_pages)
        total_free = len(self.free_pages)
        shared_pages = sum(1 for page in self.pages.values() 
                          if page.state == MemoryState.SHARED)
        
        return {
            'total_pages': self.total_pages,
            'allocated_pages': total_allocated,
            'free_pages': total_free,
            'shared_pages': shared_pages,
            'utilization': total_allocated / self.total_pages if self.total_pages > 0 else 0.0
        }
    
    def to_dict(self) -> Dict:
        """Convert physical memory state to dictionary"""
        return {
            'statistics': self.get_statistics(),
            'pages': {addr: page.to_dict() for addr, page in self.pages.items()},
            'free_pages': list(self.free_pages),
            'allocated_pages': list(self.allocated_pages)
        }

class ProcessManager:
    """Manages multiple processes and their virtual memory spaces"""
    
    def __init__(self, physical_memory_size: int = 1024):
        self.physical_memory = PhysicalMemory(physical_memory_size)
        self.processes: Dict[int, Process] = {}
        self.next_pid = 1
        self.process_memory_simulators = {}  # PID -> MemorySimulator mapping
        
    def create_process(self, name: str = None) -> int:
        """Create a new process"""
        pid = self.next_pid
        self.next_pid += 1
        
        process = Process(pid, name)
        self.processes[pid] = process
        
        # Create a memory simulator for this process with custom page table
        from .memory_simulator import MemorySimulator
        from .page_table import Sv32PageTable
        
        # Create a custom page table that uses our physical memory manager
        class IntegratedPageTable(Sv32PageTable):
            def __init__(self, process_manager, process_id):
                super().__init__()
                self.process_manager = process_manager
                self.process_id = process_id
            
            def allocate_physical_page(self) -> int:
                """Allocate a physical page through the process manager"""
                page_addr = self.process_manager.physical_memory.allocate_page(self.process_id)
                if page_addr is None:
                    raise RuntimeError("No free physical pages available")
                return page_addr
        
        # Create the integrated page table
        integrated_page_table = IntegratedPageTable(self, pid)
        
        # Create memory simulator with the integrated page table
        simulator = MemorySimulator()
        simulator.page_table = integrated_page_table
        
        self.process_memory_simulators[pid] = simulator
        
        return pid
    
    def terminate_process(self, pid: int) -> bool:
        """Terminate a process and free its memory"""
        if pid not in self.processes:
            return False
        
        process = self.processes[pid]
        
        # Free all pages owned by this process
        for vpn, ppn in process.virtual_pages.items():
            self.physical_memory.deallocate_page(ppn, pid)
        
        # Remove process
        del self.processes[pid]
        if pid in self.process_memory_simulators:
            del self.process_memory_simulators[pid]
        
        return True
    
    def simulate_address_access(self, pid: int, virtual_address: int) -> Dict:
        """Simulate a memory access for a specific process"""
        if pid not in self.processes:
            return {'error': 'Process not found'}
        
        process = self.processes[pid]
        simulator = self.process_memory_simulators[pid]
        
        # Update process access time
        process.last_access_time = time.time()
        
        # Run simulation
        result = simulator.simulate_address(virtual_address)
        
        # Update process memory usage if a new page was allocated
        if result.get('translation_successful', False):
            vpn = virtual_address >> 12  # Extract VPN
            if vpn not in process.virtual_pages:
                # New page was allocated, update process state
                process.virtual_pages[vpn] = result['physical_address']
                process.memory_usage += 1
        
        # Add process-specific information
        result['process_id'] = pid
        result['process_name'] = process.name
        result['process_memory_usage'] = process.memory_usage
        
        return result
    
    def get_process_state(self, pid: int) -> Optional[Dict]:
        """Get the state of a specific process"""
        if pid not in self.processes:
            return None
        
        process = self.processes[pid]
        simulator = self.process_memory_simulators[pid]
        
        return {
            'process': process.to_dict(),
            'tlb_state': simulator.get_tlb_state(),
            'page_table_state': simulator.get_page_table_state(),
            'performance_metrics': simulator._calculate_performance_metrics()
        }
    
    def get_all_processes_state(self) -> Dict:
        """Get state of all processes"""
        return {
            'processes': {pid: self.get_process_state(pid) for pid in self.processes},
            'physical_memory': self.physical_memory.to_dict(),
            'total_processes': len(self.processes)
        }
    
    def reset(self):
        """Reset the process manager"""
        self.processes.clear()
        self.process_memory_simulators.clear()
        self.next_pid = 1
        self.physical_memory = PhysicalMemory(self.physical_memory.total_pages)
