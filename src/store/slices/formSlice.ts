import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface FormState {loading: boolean
    error: string | null
    success: boolean}
const initialState: FormState = {
    loading: false,
    error: null,
    success: false,}
export const formSlice = createSlice({
    name: 'form',
    initialState,
    reducers: {
        setFormLoading: (state, action: PayloadAction<boolean>) => {state.loading = action.payload},
        setFormError: (state, action: PayloadAction<string | null>) => {state.error = action.payload},
        resetForm: (state) => {
            state.loading = false
            state.error = null
            state.success = false},},
})
export const { setFormLoading, setFormError, resetForm } = formSlice.actions
export default formSlice.reducer