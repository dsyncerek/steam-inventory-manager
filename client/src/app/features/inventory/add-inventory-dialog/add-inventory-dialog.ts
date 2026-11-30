import { ChangeDetectionStrategy, Component, inject, Injectable, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { Inventory } from '../../../core/models';
import { errorMessage, Notifier } from '../../../core/notifier';
import { controlError } from '../../../shared/validators';
import { BotsStore } from '../../bots/bots.store';

const PRESETS = [
  { label: 'Counter-Strike 2', appId: 730, contextId: 2 },
  { label: 'Dota 2', appId: 570, contextId: 2 },
  { label: 'Team Fortress 2', appId: 440, contextId: 2 },
  { label: 'Rust', appId: 252490, contextId: 2 },
  { label: 'Steam', appId: 753, contextId: 6 },
];

export interface AddInventoryData {
  botSteamId: string;
}

@Component({
  selector: 'app-add-inventory',
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatChipsModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressBar,
  ],
  templateUrl: './add-inventory-dialog.html',
  styleUrl: './add-inventory-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddInventory {
  private readonly store = inject(BotsStore);
  private readonly notifier = inject(Notifier);
  private readonly dialogRef = inject<MatDialogRef<AddInventory, Inventory>>(MatDialogRef);
  private readonly data = inject<AddInventoryData>(MAT_DIALOG_DATA);

  protected readonly presets = PRESETS;
  protected readonly controlError = controlError;
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    appId: [730, [Validators.required, Validators.min(1)]],
    contextId: [2, [Validators.required, Validators.min(1)]],
  });

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    const { appId, contextId } = this.form.getRawValue();

    try {
      const inventory = await this.store.addInventory(this.data.botSteamId, appId, contextId);
      this.notifier.success(`Imported ${inventory.count} items`);
      this.dialogRef.close(inventory);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}

@Injectable({ providedIn: 'root' })
export class AddInventoryDialog {
  private readonly dialog = inject(MatDialog);

  open(botSteamId: string): MatDialogRef<AddInventory, Inventory> {
    return this.dialog.open<AddInventory, AddInventoryData, Inventory>(AddInventory, { data: { botSteamId } });
  }
}
