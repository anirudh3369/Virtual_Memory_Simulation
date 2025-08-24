"""
RISC-V Sv32 Page Table Implementation

This module implements the RISC-V Sv32 two-level page table format
as specified in the RISC-V Privileged Architecture specification.
"""

import random
from typing import Dict, List, Tuple, Optional

class PageTableEntry:
    """Represents a single page table entry in the Sv32 format"""
    
    def __init__(self):
        # Valid bit (V)
        self.valid = False
        
        # Read, Write, Execute permissions (R, W, X)
        self.readable = False
        self.writable = False
        self.executable = False
        
        # User mode accessible (U)
        self.user_accessible = False
        
        # Global mapping (G)
        self.global_mapping = False
        
        # Accessed and Dirty bits (A, D)
        self.accessed = False
        self.dirty = False
        
        # Reserved for supervisor software (RSW)
        self.rsw = 0
        
        # Physical page number (PPN)
        self.ppn = 0
        
        # Physical address (calculated from PPN)
        self.physical_address = 0
    
    def to_dict(self) -> Dict:
        """Convert page table entry to dictionary for JSON serialization"""
        return {
            'valid': self.valid,
            'readable': self.readable,
            'writable': self.writable,
            'executable': self.executable,
            'user_accessible': self.user_accessible,
            'global_mapping': self.global_mapping,
            'accessed': self.accessed,
            'dirty': self.dirty,
            'rsw': self.rsw,
            'ppn': self.ppn,
            'physical_address': self.physical_address
        }
    
    def from_dict(self, data: Dict):
        """Load page table entry from dictionary"""
        self.valid = data.get('valid', False)
        self.readable = data.get('readable', False)
        self.writable = data.get('writable', False)
        self.executable = data.get('executable', False)
        self.user_accessible = data.get('user_accessible', False)
        self.global_mapping = data.get('global_mapping', False)
        self.accessed = data.get('accessed', False)
        self.dirty = data.get('dirty', False)
        self.rsw = data.get('rsw', 0)
        self.ppn = data.get('ppn', 0)
        self.physical_address = data.get('physical_address', 0)

class Sv32PageTable:
    """
    RISC-V Sv32 Two-Level Page Table Implementation
    
    Sv32 uses a two-level page table structure:
    - Level 1: Page Directory (10 bits)
    - Level 2: Page Table (10 bits)
    - Page Offset: 12 bits
    """
    
    def __init__(self):
        # Page size is 4KB (2^12 bytes)
        self.page_size = 4096
        
        # Virtual address is 32 bits
        self.virtual_address_bits = 32
        
        # Page offset is 12 bits
        self.page_offset_bits = 12
        
        # VPN bits for each level (10 bits each)
        self.vpn_bits = 10
        
        # Physical address space (we'll use 32 bits for simplicity)
        self.physical_address_bits = 32
        
        # Root page table address (physical address)
        self.root_ppn = 0x1000  # Start at 4KB boundary
        
        # Page directory (Level 1)
        self.page_directory = {}
        
        # Page tables (Level 2)
        self.page_tables = {}
        
        # Physical memory allocation tracking
        self.next_physical_page = 0x2000  # Start allocating from 8KB
        
        # Statistics
        self.page_faults = 0
        self.page_allocations = 0
    
    def get_vpn_parts(self, virtual_address: int) -> Tuple[int, int]:
        """
        Extract VPN1 and VPN0 from virtual address
        
        Args:
            virtual_address: 32-bit virtual address
            
        Returns:
            Tuple of (vpn1, vpn0) where each is 10 bits
        """
        # Extract VPN1 (bits 31-22)
        vpn1 = (virtual_address >> 22) & 0x3FF
        
        # Extract VPN0 (bits 21-12)
        vpn0 = (virtual_address >> 12) & 0x3FF
        
        return vpn1, vpn0
    
    def get_page_offset(self, virtual_address: int) -> int:
        """
        Extract page offset from virtual address
        
        Args:
            virtual_address: 32-bit virtual address
            
        Returns:
            Page offset (12 bits)
        """
        return virtual_address & 0xFFF
    
    def allocate_physical_page(self) -> int:
        """
        Allocate a new physical page
        
        Returns:
            Physical address of allocated page
        """
        physical_address = self.next_physical_page
        self.next_physical_page += self.page_size
        self.page_allocations += 1
        return physical_address
    
    def create_page_table_entry(self, physical_address: int, permissions: Dict = None) -> PageTableEntry:
        """
        Create a new page table entry
        
        Args:
            physical_address: Physical address for the page
            permissions: Dictionary of permissions (readable, writable, executable, user_accessible)
            
        Returns:
            New PageTableEntry
        """
        entry = PageTableEntry()
        entry.valid = True
        entry.physical_address = physical_address
        entry.ppn = physical_address >> 12
        
        # Set default permissions if not specified
        if permissions:
            entry.readable = permissions.get('readable', True)
            entry.writable = permissions.get('writable', True)
            entry.executable = permissions.get('executable', False)
            entry.user_accessible = permissions.get('user_accessible', False)
        else:
            entry.readable = True
            entry.writable = True
            entry.executable = False
            entry.user_accessible = False
        
        return entry
    
    def translate_address(self, virtual_address: int) -> Tuple[bool, Optional[int], List[Dict]]:
        """
        Translate virtual address to physical address
        
        Args:
            virtual_address: 32-bit virtual address
            
        Returns:
            Tuple of (success, physical_address, walk_trace)
        """
        walk_trace = []
        
        # Extract VPN parts and page offset
        vpn1, vpn0 = self.get_vpn_parts(virtual_address)
        page_offset = self.get_page_offset(virtual_address)
        
        walk_trace.append({
            'step': 'start',
            'virtual_address': virtual_address,
            'vpn1': vpn1,
            'vpn0': vpn0,
            'page_offset': page_offset
        })
        
        # Level 1: Page Directory lookup
        if vpn1 not in self.page_directory:
            # Page directory entry doesn't exist - page fault
            self.page_faults += 1
            walk_trace.append({
                'step': 'page_fault',
                'level': 1,
                'reason': 'Page directory entry not found'
            })
            return False, None, walk_trace
        
        pde = self.page_directory[vpn1]
        walk_trace.append({
            'step': 'level1_lookup',
            'vpn1': vpn1,
            'entry_found': pde.valid,
            'ppn': pde.ppn if pde.valid else None
        })
        
        if not pde.valid:
            # Page directory entry is invalid - page fault
            self.page_faults += 1
            walk_trace.append({
                'step': 'page_fault',
                'level': 1,
                'reason': 'Page directory entry invalid'
            })
            return False, None, walk_trace
        
        # Level 2: Page Table lookup
        page_table_address = pde.physical_address
        if vpn1 not in self.page_tables:
            # Page table doesn't exist - page fault
            self.page_faults += 1
            walk_trace.append({
                'step': 'page_fault',
                'level': 2,
                'reason': 'Page table not found'
            })
            return False, None, walk_trace
        
        page_table = self.page_tables[vpn1]
        if vpn0 not in page_table:
            # Page table entry doesn't exist - page fault
            self.page_faults += 1
            walk_trace.append({
                'step': 'page_fault',
                'level': 2,
                'reason': 'Page table entry not found'
            })
            return False, None, walk_trace
        
        pte = page_table[vpn0]
        walk_trace.append({
            'step': 'level2_lookup',
            'vpn0': vpn0,
            'entry_found': pte.valid,
            'ppn': pte.ppn if pte.valid else None
        })
        
        if not pte.valid:
            # Page table entry is invalid - page fault
            self.page_faults += 1
            walk_trace.append({
                'step': 'page_fault',
                'level': 2,
                'reason': 'Page table entry invalid'
            })
            return False, None, walk_trace
        
        # Set accessed bit
        pte.accessed = True
        
        # Calculate physical address
        physical_address = pte.physical_address + page_offset
        
        walk_trace.append({
            'step': 'translation_complete',
            'physical_address': physical_address,
            'page_offset': page_offset
        })
        
        return True, physical_address, walk_trace
    
    def handle_page_fault(self, virtual_address: int, permissions: Dict = None) -> bool:
        """
        Handle a page fault by allocating and mapping the missing page
        
        Args:
            virtual_address: Virtual address that caused the page fault
            permissions: Permissions for the new page
            
        Returns:
            True if page fault was handled successfully
        """
        vpn1, vpn0 = self.get_vpn_parts(virtual_address)
        
        # Ensure page directory entry exists
        if vpn1 not in self.page_directory:
            self.page_directory[vpn1] = PageTableEntry()
        
        pde = self.page_directory[vpn1]
        
        # If page directory entry is not valid, create a page table for it
        if not pde.valid:
            page_table_address = self.allocate_physical_page()
            pde.valid = True
            pde.physical_address = page_table_address
            pde.ppn = page_table_address >> 12
            
            # Initialize the page table
            self.page_tables[vpn1] = {}
        
        # Ensure page table exists
        if vpn1 not in self.page_tables:
            self.page_tables[vpn1] = {}
        
        page_table = self.page_tables[vpn1]
        
        # Create page table entry
        if vpn0 not in page_table:
            page_table[vpn0] = PageTableEntry()
        
        pte = page_table[vpn0]
        
        # Allocate physical page and set up entry
        physical_address = self.allocate_physical_page()
        new_entry = self.create_page_table_entry(physical_address, permissions)
        
        # Copy properties to existing entry
        pte.__dict__.update(new_entry.__dict__)
        
        return True
    
    def get_statistics(self) -> Dict:
        """Get page table statistics"""
        return {
            'page_faults': self.page_faults,
            'page_allocations': self.page_allocations,
            'page_directory_entries': len(self.page_directory),
            'total_page_table_entries': sum(len(pt) for pt in self.page_tables.values())
        }
    
    def reset(self):
        """Reset the page table"""
        self.page_directory = {}
        self.page_tables = {}
        self.next_physical_page = 0x2000
        self.page_faults = 0
        self.page_allocations = 0
