import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ScListagemComponent } from './sc-listagem.component';

describe('ScListagemComponent', () => {
  let component: ScListagemComponent;
  let fixture: ComponentFixture<ScListagemComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ScListagemComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ScListagemComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
