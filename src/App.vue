<script setup lang="ts">
import HelloWorld from '@/components/HelloWorld.vue'

const appTitle = import.meta.env.VITE_APP_TITLE
const secret = import.meta.env.SECRET_KEY
console.log('环境变量测试:', { appTitle, secret })
</script>

<template>
  <h1>{{ appTitle }}</h1>
  <HelloWorld />
</template>
