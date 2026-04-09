import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ScListagemComponent } from './components/sc-listagem/sc-listagem.component';

const routes: Routes = [
  {
    path: 'listagem',
    component: ScListagemComponent,
  },

  {
    path: '',
    redirectTo: '/listagem',
    pathMatch: 'full',
  },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
