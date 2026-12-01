<template>
    <div class="flex min-h-screen items-center justify-center bg-surface-50 p-6 dark:bg-surface-950">
        <div class="flex max-w-md flex-col items-center text-center">
            <span class="text-green-500 dark:text-green-300 font-bold text-3xl">404</span>
            <h1 class="mb-3 mt-4 text-4xl font-bold text-surface-900 dark:text-surface-0">Pagina no encontrada</h1>
            <p class="mb-8 text-surface-600 dark:text-surface-300">El recurso solicitado no esta disponible.</p>
            <Button as="router-link" label="Ir al inicio" to="/" />
        </div>
    </div>
</template>
