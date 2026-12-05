import { configureStore } from '@reduxjs/toolkit'
import userReducer from './slices/userSlice'
import formReducer from './slices/formSlice'
import chatReducer from './slices/chatSlice'
import socketReducer from './slices/socketSlice'
import uiReducer from './slices/uiSlice'
import callReducer from './slices/callSlice'

export const store = configureStore({
    reducer: {
        user: userReducer,
        form: formReducer,
        chat: chatReducer,
        socket: socketReducer,
        ui: uiReducer,
        call: callReducer,
    },
})
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch