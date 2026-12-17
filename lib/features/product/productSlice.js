import { createSlice } from '@reduxjs/toolkit'

const productSlice = createSlice({
    name: 'product',
    initialState: { list: [], status: 'loading' },
    reducers: {
        setProduct: (state, action) => { state.list = action.payload; state.status = "ready" },
        catalogError: state => { state.status = "error" },
        clearProduct: (state) => { state.list = [] }
    }
})

export const { setProduct, clearProduct, catalogError } = productSlice.actions
export default productSlice.reducer
