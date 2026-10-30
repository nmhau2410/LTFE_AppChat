import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface UserState {
    currentUser: { id: string; name: string; email: string } | null
    status: 'idle' | 'loading' | 'succeeded' | 'failed'
    error: string | null}
const initialState: UserState = {currentUser: null, status: 'idle', error: null,}
export const userSlice = createSlice({name: 'user', initialState,
    reducers: {
        setUser: (state, action: PayloadAction<UserState['currentUser']>) => {state.currentUser = action.payload},
        logout: (state) => {state.currentUser = null},},})
export const { setUser, logout } = userSlice.actions
export default userSlice.reducer