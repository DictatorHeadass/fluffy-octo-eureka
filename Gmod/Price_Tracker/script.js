// Import Supabase client
import { supabase } from './supabase.js';

// Debug log
console.log('Script loaded, Supabase client:', supabase ? 'OK' : 'Not initialized');

document.addEventListener('DOMContentLoaded', async () => {
    const itemForm = document.getElementById('itemForm');
    const priceList = document.getElementById('priceList');
    const totalValueElement = document.getElementById('totalValue');
    const clearAllButton = document.getElementById('clearAll');
    
    let items = [];
    
    // Initialize the app
    async function initApp() {
        await fetchItems();
        renderItems();
    }
    
    // Fetch items from Supabase and update the UI
    async function fetchItems() {
        try {
            console.log('Fetching items from Supabase...');
            const { data, error } = await supabase
                .from('gmod_items')
                .select('*')
                .order('created_at', { ascending: false });
                
            if (error) throw error;
            
            console.log('Fetched items:', data);
            items = (data || []).map(item => ({
                ...item,
                // Ensure quantity is a number
                quantity: Number(item.quantity) || 1
            }));
            
            // Always re-render after fetching
            renderItems();
            return items;
        } catch (error) {
            console.error('Error fetching items:', error);
            alert('Error loading items. Please refresh the page.');
            return [];
        }
    }
    
    // Initialize the app
    initApp();
    
    // Add new item
    itemForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const itemName = document.getElementById('itemName').value.trim();
        const itemPrice = parseFloat(document.getElementById('itemPrice').value);
        const itemQuantity = parseInt(document.getElementById('itemQuantity').value) || 1;
        
        if (itemName && !isNaN(itemPrice) && itemPrice > 0) {
            // Disable form while processing
            const submitBtn = itemForm.querySelector('button[type="submit"]');
            const originalBtnText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = 'Adding...';
            
            try {
                // First add to database
                const { data, error } = await supabase
                    .from('gmod_items')
                    .insert([
                        { 
                            name: itemName, 
                            price: itemPrice, 
                            quantity: Number(itemQuantity) || 1
                        }
                    ])
                    .select()
                    .single();
                    
                if (error) throw error;
                
                // Then fetch fresh data from the database
                await fetchItems();
                
                // Reset the form
                itemForm.reset();
                document.getElementById('itemName').focus();
                
                console.log('Item added successfully:', data);
            } catch (error) {
                console.error('Error adding item:', error);
                alert('Error adding item. Please try again.');
            } finally {
                // Re-enable form
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalBtnText;
            }
        }
    });
    
    // Clear all items
    clearAllButton.addEventListener('click', async () => {
        if (confirm('Are you sure you want to clear all items? This cannot be undone.')) {
            try {
                const { error } = await supabase
                    .from('gmod_items')
                    .delete()
                    .neq('id', 0); // Delete all items
                
                if (error) throw error;
                
                items = [];
                renderItems();
            } catch (error) {
                console.error('Error clearing items:', error);
                alert('Error clearing items. Please try again.');
            }
        }
    });
    
    // Render items in the table
    function renderItems() {
        priceList.innerHTML = '';
        let totalValue = 0;
        
        if (items.length === 0) {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td colspan="5" class="text-center text-muted py-4">
                    No items added yet. Start by adding an item above.
                </td>
            `;
            priceList.appendChild(row);
        } else {
            items.forEach((item, index) => {
                const itemTotal = item.price * item.quantity;
                totalValue += itemTotal;
                
                const row = document.createElement('tr');
                row.dataset.id = item.id;
                row.innerHTML = `
                    <td>${item.name}</td>
                    <td>$${item.price.toFixed(2)}</td>
                    <td class="quantity-controls">
                        <button class="btn btn-sm btn-outline-secondary quantity-btn decrease" data-id="${item.id}">-</button>
                        <input type="number" class="form-control form-control-sm quantity-input" value="${item.quantity}" min="1" data-id="${item.id}">
                        <button class="btn btn-sm btn-outline-secondary quantity-btn increase" data-id="${item.id}">+</button>
                    </td>
                    <td>$${itemTotal.toFixed(2)}</td>
                    <td class="actions">
                        <button class="btn btn-sm btn-danger delete-item" data-id="${item.id}">Delete</button>
                    </td>
                `;
                priceList.appendChild(row);
            });
            
            // Add event listeners for quantity controls
            document.querySelectorAll('.increase').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = parseInt(e.target.dataset.id);
                    updateQuantity(id, 1);
                });
            });
            
            document.querySelectorAll('.decrease').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = parseInt(e.target.dataset.id);
                    updateQuantity(id, -1);
                });
            });
            
            document.querySelectorAll('.quantity-input').forEach(input => {
                input.addEventListener('change', (e) => {
                    const id = parseInt(e.target.dataset.id);
                    const newQuantity = parseInt(e.target.value) || 1;
                    setQuantity(id, newQuantity);
                });
            });
            
            // Add event listeners for delete buttons
            document.querySelectorAll('.delete-item').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const id = parseInt(e.target.dataset.id);
                    deleteItem(id);
                });
            });
        }
        
        totalValueElement.textContent = totalValue.toFixed(2);
    }
    
    // Update item quantity
    async function updateQuantity(id, change) {
        const item = items.find(item => item.id === id);
        if (item) {
            const newQuantity = Number(item.quantity) + change;
            if (newQuantity >= 1) {
                try {
                    // Update the UI optimistically
                    item.quantity = newQuantity;
                    renderItems();
                    
                    // Then update the database
                    const { error } = await supabase
                        .from('gmod_items')
                        .update({ 
                            quantity: newQuantity,
                            updated_at: new Date().toISOString()
                        })
                        .eq('id', id);
                    
                    if (error) throw error;
                    
                    // Refresh data from the database to ensure consistency
                    await fetchItems();
                } catch (error) {
                    console.error('Error updating quantity:', error);
                    alert('Error updating quantity. Please try again.');
                    // Revert UI on error
                    await fetchItems();
                }
            }
        }
    }
    
    // Set specific quantity
    async function setQuantity(id, quantity) {
        const item = items.find(item => item.id === id);
        const quantityNum = Number(quantity);
        if (item && quantityNum >= 1) {
            try {
                // Update UI optimistically
                item.quantity = quantityNum;
                renderItems();
                
                // Then update the database
                const { error } = await supabase
                    .from('gmod_items')
                    .update({ 
                        quantity: quantityNum,
                        updated_at: new Date().toISOString()
                    })
                    .eq('id', id);
                
                if (error) throw error;
                
                // Refresh data to ensure consistency
                await fetchItems();
            } catch (error) {
                console.error('Error setting quantity:', error);
                alert('Error updating quantity. Please try again.');
                // Revert UI on error
                await fetchItems();
            }
        }
    }
    
    // Delete item
    async function deleteItem(id) {
        if (confirm('Are you sure you want to delete this item?')) {
            try {
                // Optimistically remove from UI
                const itemToDelete = items.find(item => item.id === id);
                if (itemToDelete) {
                    items = items.filter(item => item.id !== id);
                    renderItems();
                }
                
                // Then delete from database
                const { error } = await supabase
                    .from('gmod_items')
                    .delete()
                    .eq('id', id);
                
                if (error) throw error;
                
                // Final refresh to ensure consistency
                await fetchItems();
            } catch (error) {
                console.error('Error deleting item:', error);
                alert('Error deleting item. Please try again.');
                // Revert UI on error
                await fetchItems();
            }
        }
    }
});
